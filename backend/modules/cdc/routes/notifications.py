from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os
from ..models.job_notification import (
    JobNotificationCreate,
    JobNotificationUpdate,
    JobNotificationResponse,
    PostUpdateRequest,
    SendNotificationRequest,
    UpdateItem
)
from ..models.approval import ApprovalRequest, ApprovalResponse
from ..models.application import ApplicationResponse
from shared.middleware.auth import require_cdc_member, require_cdc_director
from shared.core.database import drives, applications, notifications, users, profiles, external_application_tracks
from shared.utils.calendar_utils import (
    create_calendar_events_for_drive,
    delete_drive_calendar_events,
    update_drive_deadline_events
)
from shared.utils.eligibility import is_eligible as shared_is_eligible
from shared.utils.application_status import (
    apply_applicant_pipeline_update,
    normalize_selection_process,
    mark_student_placed as mark_student_placed_from_drive,
)
from shared.utils.drive_fields import (
    parse_salary_range,
    normalize_locations,
    normalize_eligibility_years,
    normalize_eligibility_criteria,
)
from bson import ObjectId
from datetime import datetime
import uuid
import random
import string
import re

router = APIRouter(prefix="/api/cdc/notifications", tags=["CDC Job Notifications"])


def _sanitize_whatsapp_markdown(text: str | None) -> str:
    if not text:
        return ""
    value = str(text)
    value = re.sub(r"\*\*(.+?)\*\*", r"\1", value)
    value = re.sub(r"__(.+?)__", r"\1", value)
    value = re.sub(r"~~(.+?)~~", r"\1", value)
    value = re.sub(r"(?m)^\s*[-*_]{3,}\s*$", "", value)
    return value.strip()


def normalize_required_documents(value) -> List[str]:
    """Normalize requiredDocuments from string or list; empty falls back to Resume + ID Card."""
    if isinstance(value, str):
        docs = [doc.strip() for doc in value.split(",") if doc.strip()]
    elif isinstance(value, list):
        docs = [str(doc).strip() for doc in value if str(doc or "").strip()]
    else:
        docs = []
    return docs if docs else ["Resume", "ID Card"]


def snapshot_to_drive_fields(snapshot: Optional[dict]) -> dict:
    """Map approval snapshot fields back onto drives collection fields."""
    if not snapshot:
        return {}

    location = snapshot.get("location", "")
    if isinstance(location, list):
        location_value = location if location else ["Not Specified"]
    elif location:
        location_value = [location]
    else:
        location_value = ["Not Specified"]

    selection_process = snapshot.get("selectionProcess", [])
    if isinstance(selection_process, str):
        parts = [p.strip() for p in re.split(r"\s*->\s*|\s*→\s*", selection_process) if p.strip()]
        selection_value = parts if parts else selection_process
    else:
        selection_value = selection_process or []

    ctc = snapshot.get("salaryLpa", 0) or 0
    try:
        ctc = float(ctc)
    except (TypeError, ValueError):
        ctc = 0.0

    return {
        "company": snapshot.get("company", ""),
        "role": snapshot.get("jobRole", ""),
        "description": snapshot.get("jobDescription", ""),
        "driveCategory": snapshot.get("driveCategory"),
        "jobType": snapshot.get("jobType", "Full-time"),
        "location": location_value,
        "ctc": ctc,
        "ctcBreakdown": {"base": ctc, "bonus": 0, "other": 0},
        "deadline": snapshot.get("applicationDeadline"),
        "requiredSkills": snapshot.get("requiredSkills", []) or [],
        "benefits": snapshot.get("benefits", []) or [],
        "eligibilityCriteria": snapshot.get("eligibilityCriteria", {}) or {},
        "requiredDocuments": normalize_required_documents(snapshot.get("requiredDocuments")),
        "selectionProcess": selection_value,
        "contactName": snapshot.get("contactName", ""),
        "contactDesignation": snapshot.get("contactDesignation", ""),
        "contactEmail": snapshot.get("contactEmail", ""),
        "contactPhone": snapshot.get("contactPhone", ""),
        "contactOfficeHours": snapshot.get("contactOfficeHours", ""),
    }


class ApplicantUpdateRequest(BaseModel):
    status: Optional[str] = None
    currentRound: Optional[str] = None
    remarks: Optional[str] = None


class ApplicantBulkUpdateRequest(BaseModel):
    applicantIds: List[str]
    currentRound: str
    status: Optional[str] = None
    remarks: Optional[str] = None
    # R4 — when true, reject other non-terminal applicants currently at this round
    rejectOthersInRound: Optional[bool] = False


def generate_drive_code(company: str) -> str:
    """Generate unique drive code for a placement drive"""
    if not company:
        company = "DRV"
    
    company_prefix = company[:3].upper().replace(" ", "")
    random_suffix = ''.join(random.choices(string.digits, k=4))
    
    # Check uniqueness
    code = f"{company_prefix}{random_suffix}"
    existing = drives.find_one({"driveCode": code})
    
    if existing:
        # Fallback to random code
        code = f"DRV{random.randint(1000, 9999)}"
    
    return code


def transform_to_drive_format(notification_data: dict, current_user_email: str) -> dict:
    """Transform job notification data to drives collection format"""
    
    # D3 — robust salary parse + structured CTC
    salary_meta = parse_salary_range(notification_data.get("salaryRange"))
    ctc = float(salary_meta.get("ctc") or 0)
    
    # Parse selection process — always store as string[] (D6)
    selection_process = normalize_selection_process(
        notification_data.get("selectionProcess")
    )
    if not selection_process:
        selection_process = ["Resume Screening", "Technical Interview", "HR Interview"]

    # D4 — locations as city array
    locations = normalize_locations(notification_data.get("location"))

    # D5 — normalize eligibility (years, CGPA keys, branches, gender)
    eligibility = normalize_eligibility_criteria(
        notification_data.get("eligibilityCriteria", {}) or {}
    )
    
    # Build contact information (both flat fields and nested for backward compatibility)
    contact_info = {}
    if notification_data.get("contactName"):
        contact_info["name"] = notification_data.get("contactName")
    if notification_data.get("contactEmail"):
        contact_info["email"] = notification_data.get("contactEmail")
    if notification_data.get("contactPhone"):
        contact_info["phone"] = notification_data.get("contactPhone")
    if notification_data.get("contactDesignation"):
        contact_info["designation"] = notification_data.get("contactDesignation")
    if notification_data.get("contactOfficeHours"):
        contact_info["officeHours"] = notification_data.get("contactOfficeHours")
    
    # Build drives document
    drive_doc = {
        "company": notification_data.get("company", "Unknown Company"),
        "role": notification_data.get("jobRole", "Position"),
        "description": _sanitize_whatsapp_markdown(notification_data.get("jobDescription", "")),
        "driveCategory": notification_data.get("driveCategory") or notification_data.get("driveType"),
        "jobType": notification_data.get("jobType", "Full-time"),
        "location": locations,
        "ctc": ctc,
        "ctcMin": float(salary_meta.get("min") or 0),
        "ctcMax": float(salary_meta.get("max") or 0),
        "ctcCurrency": salary_meta.get("currency") or "INR",
        "ctcUnit": salary_meta.get("unit") or "LPA",
        "ctcBreakdown": {
            "base": ctc,
            "bonus": 0,
            "other": 0,
            "min": float(salary_meta.get("min") or 0),
            "max": float(salary_meta.get("max") or 0),
            "currency": salary_meta.get("currency") or "INR",
            "unit": salary_meta.get("unit") or "LPA",
        },
        "deadline": notification_data.get("applicationDeadline"),
        "postedDate": notification_data.get("postedDate", datetime.now()),
        "eligibilityCriteria": eligibility,
        "selectionProcess": selection_process,
        "requiredDocuments": normalize_required_documents(
            notification_data.get("requiredDocuments")
        ),
        "responsibilities": [],
        "requiredSkills": notification_data.get("requiredSkills", []),
        "preferredSkills": [],
        "benefits": notification_data.get("benefits", []),
        "pointOfContact": contact_info if contact_info else None,
        # Store flat contact fields for easy access (in addition to pointOfContact)
        "contactName": notification_data.get("contactName", ""),
        "contactDesignation": notification_data.get("contactDesignation", ""),
        "contactEmail": notification_data.get("contactEmail", ""),
        "contactPhone": notification_data.get("contactPhone", ""),
        "contactOfficeHours": notification_data.get("contactOfficeHours", ""),
        "status": notification_data.get("status", "Active"),
        "isExpired": notification_data.get("status", "Active") in ["Closed", "Expired"],
        "viewCount": 0,
        "applicantCount": 0,
        "announcedBy": current_user_email,
        "createdBy": current_user_email,
        "driveCode": generate_drive_code(notification_data.get("company", "")),
        "purpose": "Campus Placement",
        "updates": notification_data.get("updates", []),
        "applyType": str(notification_data.get("applyType") or "INTERNAL").strip().upper() or "INTERNAL",
        "externalApplyUrl": (notification_data.get("externalApplyUrl") or "").strip() or None,
        "externalInstructions": (notification_data.get("externalInstructions") or "").strip() or None,
        "requiresProof": bool(notification_data.get("requiresProof") or False),
        "createdAt": datetime.now(),
        "updatedAt": datetime.now()
    }

    # Normalize eligibility criteria: ensure branches empty means all, ensure genderEligibility is a list
    try:
        drive_doc["eligibilityCriteria"] = normalize_eligibility_criteria(
            drive_doc.get("eligibilityCriteria") or {}
        )
    except Exception:
        pass

    return drive_doc


def build_approval_snapshot(drive_data: dict) -> dict:
    """Build a normalized snapshot used for director approval review."""
    if not drive_data:
        return {}

    location = drive_data.get("location", [])
    if isinstance(location, list):
        normalized_location = location[0] if location else ""
    else:
        normalized_location = location or ""

    selection_process = drive_data.get("selectionProcess", [])
    if isinstance(selection_process, list):
        normalized_selection_process = " -> ".join(selection_process)
    else:
        normalized_selection_process = selection_process or ""

    required_documents = drive_data.get("requiredDocuments", [])
    if isinstance(required_documents, str):
        normalized_required_documents = [doc.strip() for doc in required_documents.split(",") if doc.strip()]
    else:
        normalized_required_documents = required_documents or []

    return {
        "company": drive_data.get("company", ""),
        "jobRole": drive_data.get("role", ""),
        "jobDescription": drive_data.get("description", ""),
        "driveCategory": drive_data.get("driveCategory", ""),
        "jobType": drive_data.get("jobType", ""),
        "location": normalized_location,
        "salaryLpa": drive_data.get("ctc", 0),
        "applicationDeadline": drive_data.get("deadline"),
        "status": drive_data.get("status", ""),
        "requiredSkills": drive_data.get("requiredSkills", []) or [],
        "benefits": drive_data.get("benefits", []) or [],
        "eligibilityCriteria": drive_data.get("eligibilityCriteria", {}) or {},
        "requiredDocuments": normalized_required_documents,
        "selectionProcess": normalized_selection_process,
        "genderEligibility": drive_data.get("eligibilityCriteria", {}).get("genderEligibility", ""),
        "contactName": drive_data.get("contactName", ""),
        "contactDesignation": drive_data.get("contactDesignation", ""),
        "contactEmail": drive_data.get("contactEmail", ""),
        "contactPhone": drive_data.get("contactPhone", ""),
        "contactOfficeHours": drive_data.get("contactOfficeHours", "")
    }


def build_changed_fields(before_snapshot: Optional[dict], after_snapshot: Optional[dict]) -> List[dict]:
    """Generate field-level diffs between before and after snapshots."""
    if not before_snapshot and not after_snapshot:
        return []

    before = before_snapshot or {}
    after = after_snapshot or {}
    all_keys = sorted(set(before.keys()) | set(after.keys()))

    changes = []
    for key in all_keys:
        old_value = before.get(key)
        new_value = after.get(key)
        if old_value != new_value:
            changes.append({
                "field": key,
                "from": old_value,
                "to": new_value
            })

    return changes


def build_approval_request_payload(
    request_type: str,
    submitted_by: str,
    before_snapshot: Optional[dict],
    after_snapshot: Optional[dict]
) -> dict:
    """Build approval request metadata persisted with the drive."""
    changed_fields = build_changed_fields(before_snapshot, after_snapshot)
    return {
        "requestType": request_type,
        "submittedBy": submitted_by,
        "submittedAt": datetime.now(),
        "beforeSnapshot": before_snapshot,
        "afterSnapshot": after_snapshot,
        "changedFields": changed_fields,
        "changedFieldCount": len(changed_fields)
    }


def log_drive_submission_activity(
    *,
    drive_id: str,
    drive: dict,
    request_type: str,
    performed_by: str,
    approval_request: Optional[dict] = None,
):
    """Cumulative history entry whenever CDC submits/resubmits for director approval."""
    req = approval_request if isinstance(approval_request, dict) else {}
    notifications.insert_one({
        "type": "drive_submission",
        "action": "submit",
        "driveId": str(drive_id),
        "driveName": f"{drive.get('company')} - {drive.get('role')}",
        "requestType": request_type,
        "performedBy": performed_by,
        "timestamp": datetime.now(),
        "beforeSnapshot": req.get("beforeSnapshot"),
        "afterSnapshot": req.get("afterSnapshot"),
        "changedFields": req.get("changedFields") or [],
    })


def build_approval_history_entry(
    *,
    drive: dict,
    approval_request: dict,
    action: str,
    pending_action: str,
    decided_by: str,
    reason: Optional[str],
    resulting_status: str,
) -> dict:
    """Immutable director decision record (every approve/reject version)."""
    request = approval_request if isinstance(approval_request, dict) else {}
    before_snapshot = request.get("beforeSnapshot")
    after_snapshot = request.get("afterSnapshot")
    if not after_snapshot:
        after_snapshot = build_approval_snapshot(drive)
    changed_fields = request.get("changedFields")
    if not isinstance(changed_fields, list):
        changed_fields = build_changed_fields(before_snapshot, after_snapshot)

    return {
        "id": str(ObjectId()),
        "driveId": str(drive.get("_id")),
        "action": action,
        "requestType": pending_action or request.get("requestType") or "create",
        "reason": reason,
        "decidedBy": decided_by,
        "decidedAt": datetime.now(),
        "resultingStatus": resulting_status,
        "company": drive.get("company") or (after_snapshot or {}).get("company") or "",
        "jobRole": drive.get("role") or (after_snapshot or {}).get("jobRole") or "",
        "cdcMember": drive.get("announcedBy") or drive.get("createdBy") or "",
        "applicationDeadline": drive.get("deadline") or (after_snapshot or {}).get("applicationDeadline"),
        "submittedBy": request.get("submittedBy") or drive.get("announcedBy") or drive.get("createdBy"),
        "submittedAt": request.get("submittedAt") or drive.get("updatedAt") or drive.get("createdAt"),
        "beforeSnapshot": before_snapshot,
        "afterSnapshot": after_snapshot,
        "changedFields": changed_fields,
        "changedFieldCount": len(changed_fields) if isinstance(changed_fields, list) else 0,
    }


def serialize_approval_decision(entry: dict) -> dict:
    """Shape a stored approvalHistory entry for director Approved/Rejected tabs."""
    decided_at = entry.get("decidedAt")
    submitted_at = entry.get("submittedAt")
    if hasattr(decided_at, "isoformat"):
        decided_at = decided_at.isoformat()
    if hasattr(submitted_at, "isoformat"):
        submitted_at = submitted_at.isoformat()
    deadline = entry.get("applicationDeadline")
    if hasattr(deadline, "isoformat"):
        deadline = deadline.isoformat()

    return {
        "id": entry.get("id") or str(ObjectId()),
        "driveId": entry.get("driveId"),
        "company": entry.get("company") or "",
        "jobRole": entry.get("jobRole") or "",
        "cdcMember": entry.get("cdcMember") or entry.get("submittedBy") or "",
        "createdAt": submitted_at,
        "updatedAt": decided_at,
        "applicationDeadline": deadline,
        "status": (
            "Rejected" if entry.get("action") == "reject"
            else "Pending Approval" if entry.get("action") == "submit"
            else "Active"
        ),
        "decisionAction": entry.get("action"),
        "decisionReason": entry.get("reason"),
        "decidedBy": entry.get("decidedBy"),
        "decidedAt": decided_at,
        "resultingStatus": entry.get("resultingStatus"),
        "rejectionReason": entry.get("reason") if entry.get("action") == "reject" else None,
        "approvalRequest": {
            "requestType": entry.get("requestType"),
            "submittedBy": entry.get("submittedBy"),
            "submittedAt": submitted_at,
            "beforeSnapshot": entry.get("beforeSnapshot"),
            "afterSnapshot": entry.get("afterSnapshot"),
            "changedFields": entry.get("changedFields") or [],
            "changedFieldCount": entry.get("changedFieldCount") or 0,
        },
    }


def drive_to_notification_response(drive: dict) -> dict:
    """Convert drives document to notification response format for backward compatibility"""
    # Transform updates array: rename _id to id for frontend consistency
    updates = []
    for update in drive.get("updates", []):
        transformed_update = {**update}
        if "_id" in transformed_update:
            transformed_update["id"] = transformed_update.pop("_id")
        updates.append(transformed_update)

    locations = normalize_locations(drive.get("location"))
    ctc_min = drive.get("ctcMin")
    ctc_max = drive.get("ctcMax", drive.get("ctc", 0))
    if ctc_min is None:
        breakdown = drive.get("ctcBreakdown") or {}
        ctc_min = breakdown.get("min", 0)
        ctc_max = breakdown.get("max", drive.get("ctc", 0))
    try:
        ctc_min = float(ctc_min or 0)
        ctc_max = float(ctc_max or 0)
    except (TypeError, ValueError):
        ctc_min, ctc_max = 0.0, float(drive.get("ctc") or 0)

    currency = drive.get("ctcCurrency") or (drive.get("ctcBreakdown") or {}).get("currency") or "INR"
    unit = drive.get("ctcUnit") or (drive.get("ctcBreakdown") or {}).get("unit") or "LPA"
    if ctc_min and ctc_max and ctc_min != ctc_max:
        salary_range = f"{ctc_min}-{ctc_max} {unit}"
    elif ctc_max:
        salary_range = f"{ctc_max} {unit}"
    else:
        salary_range = ""
    
    response = {
        "id": str(drive["_id"]),
        "company": drive.get("company", ""),
        "jobRole": drive.get("role", ""),
        "jobDescription": drive.get("description", ""),
        "driveCategory": drive.get("driveCategory") or drive.get("driveType") or "",
        "driveType": drive.get("driveCategory") or drive.get("driveType") or "",
        "jobType": drive.get("jobType", "Full-time"),
        # D4 — return both array (canonical) and first-city string for legacy UI
        "locations": locations,
        "location": ", ".join(locations) if locations else "",
        "salaryRange": salary_range,
        "ctc": drive.get("ctc", ctc_max),
        "ctcMin": ctc_min,
        "ctcMax": ctc_max,
        "ctcCurrency": currency,
        "ctcUnit": unit,
        "applicationDeadline": drive.get("deadline"),
        "status": drive.get("status", "Active"),
        "pendingAction": drive.get("pendingAction"),
        "cdcMember": drive.get("announcedBy") or drive.get("createdBy", ""),
        "applicants": drive.get("applicantCount", 0),
        "postedDate": drive.get("postedDate", drive.get("createdAt")),
        "createdAt": drive.get("createdAt"),
        "updatedAt": drive.get("updatedAt"),
        "requirements": ", ".join(drive.get("requiredSkills", [])),
        "requiredSkills": drive.get("requiredSkills", []),
        "benefits": drive.get("benefits", []),
        "eligibilityCriteria": normalize_eligibility_criteria(drive.get("eligibilityCriteria", {}) or {}),
        "requiredDocuments": ", ".join(drive.get("requiredDocuments", [])) if isinstance(drive.get("requiredDocuments"), list) else drive.get("requiredDocuments", ""),
        "selectionProcess": " → ".join(drive.get("selectionProcess", [])) if isinstance(drive.get("selectionProcess"), list) else (drive.get("selectionProcess") or ""),
        "contactDetails": drive.get("contactDetails", ""),
        # Try flat fields first, fallback to pointOfContact nested object for backward compatibility
        "contactName": drive.get("contactName", "") or (drive.get("pointOfContact") or {}).get("name", ""),
        "contactDesignation": drive.get("contactDesignation", "") or (drive.get("pointOfContact") or {}).get("designation", ""),
        "contactEmail": drive.get("contactEmail", "") or (drive.get("pointOfContact") or {}).get("email", ""),
        "contactPhone": drive.get("contactPhone", "") or (drive.get("pointOfContact") or {}).get("phone", ""),
        "contactOfficeHours": drive.get("contactOfficeHours", "") or (drive.get("pointOfContact") or {}).get("officeHours", ""),
        "updates": updates,
        "driveCode": drive.get("driveCode", ""),
        # Approval workflow fields
        "rejectionReason": drive.get("rejectionReason"),
        "rejectedBy": drive.get("rejectedBy"),
        "rejectedAt": drive.get("rejectedAt"),
        "rejectionContext": drive.get("rejectionContext"),
        "needsResubmit": bool(
            str(drive.get("status") or "").strip().lower() == "rejected"
            or str(drive.get("rejectionReason") or "").strip()
        ),
        "approvedBy": drive.get("approvedBy"),
        "approvedAt": drive.get("approvedAt"),
        "approvalRequest": drive.get("approvalRequest"),
        "applyType": str(drive.get("applyType") or "INTERNAL").strip().upper() or "INTERNAL",
        "externalApplyUrl": drive.get("externalApplyUrl") or "",
        "externalInstructions": drive.get("externalInstructions") or "",
        "requiresProof": bool(drive.get("requiresProof") or False),
    }
    return response


def notification_helper(notification: dict) -> dict:
    """Convert MongoDB drives document to notification response format"""
    return drive_to_notification_response(notification)


@router.post('/read-all')
def mark_all_read(cdc_user=Depends(require_cdc_member)):
    """Mark all CDC notifications as read for the current CDC member (personal notifications)."""
    email = cdc_user.get('email')
    # For CDC notifications stored in notifications collection with email field
    notifications.update_many({'email': email, 'isRead': False}, {'$set': {'isRead': True}})
    return {"message": "All CDC notifications marked as read"}


def _serialize_notification_doc(notification_doc: dict) -> dict:
    return {
        "id": str(notification_doc.get("_id")),
        "title": notification_doc.get("title", "Notification"),
        "message": notification_doc.get("message", ""),
        "type": notification_doc.get("type", "info"),
        "isRead": notification_doc.get("isRead", False),
        "createdAt": notification_doc.get("createdAt"),
        "meta": notification_doc.get("meta", {}),
    }


def _director_notification_query(current_user: dict, unread_only: bool = False):
    director_email = current_user.get("email")
    query = {
        "email": {"$in": [director_email, "cdc_directors"]},
        "title": {"$exists": True},
    }
    if unread_only:
        query["isRead"] = False
    return query


@router.get("/director")
def list_director_notifications(current_user=Depends(require_cdc_director)):
    cursor = notifications.find(_director_notification_query(current_user)).sort("createdAt", -1).limit(200)
    return {"success": True, "data": {"notifications": [_serialize_notification_doc(doc) for doc in cursor]}}


@router.get("/director/unread/count")
def director_unread_count(current_user=Depends(require_cdc_director)):
    count = notifications.count_documents(_director_notification_query(current_user, unread_only=True))
    return {"success": True, "count": count}


@router.post("/director/read-all")
def director_mark_all_read(current_user=Depends(require_cdc_director)):
    query = _director_notification_query(current_user, unread_only=True)
    result = notifications.update_many(query, {"$set": {"isRead": True}})
    return {"success": True, "message": f"Marked {result.modified_count} notifications as read"}


@router.post("/director/{notification_id}/read")
def director_mark_read(notification_id: str, current_user=Depends(require_cdc_director)):
    notification = notifications.find_one({"_id": ObjectId(notification_id)})
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    if notification.get("email") not in {current_user.get("email"), "cdc_directors"}:
        raise HTTPException(status_code=403, detail="Not authorized")

    notifications.update_one({"_id": ObjectId(notification_id)}, {"$set": {"isRead": True}})
    return {"success": True, "message": "Notification marked as read"}


def create_student_notification(email: str, title: str, message: str, notification_type: str = "info", 
                                 category: str = "drive", related_id: str = None, action_url: str = None):
    """
    Helper function to create a notification for a student in the notifications collection
    """
    notification_doc = {
        "email": email,
        "title": title,
        "message": message,
        "type": notification_type,  # info, success, warning, error
        "category": category,  # drive, application, announcement, etc.
        "isRead": False,
        "createdAt": datetime.utcnow(),
        "relatedId": related_id,
        "actionUrl": action_url
    }
    result = notifications.insert_one(notification_doc)
    return str(result.inserted_id)


def is_eligible(profile: dict, criteria: dict) -> bool:
    """Check if a student profile meets drive eligibility criteria (shared SSOT)."""
    return shared_is_eligible(profile, criteria)


@router.get("", response_model=dict)
def get_all_notifications(
    status: Optional[str] = Query(None, description="Filter by status: Active, Closed, Draft"),
    search: Optional[str] = Query(None, description="Search in company or jobRole"),
    page: int = Query(1, ge=1),
    limit: int = Query(1000, ge=1, le=10000),  # Increased default to show all drives
    current_user: dict = Depends(require_cdc_member)
):
    """
    Get all job notifications with filtering and pagination
    Protected route - requires authentication
    """
    # Build query for drives collection
    query = {}
    status_clause = None
    if status:
        normalized_status = status.strip()
        # Edit/close rejects keep status=Active but set rejectionReason — include those
        # when callers ask for Rejected (director Rejected tab / counts).
        if normalized_status.lower() == "rejected":
            status_clause = {
                "$or": [
                    {"status": {"$regex": "^Rejected$", "$options": "i"}},
                    {"rejectionReason": {"$type": "string", "$ne": ""}},
                ]
            }
        else:
            status_clause = {
                "status": {
                    "$regex": f"^{re.escape(normalized_status)}$",
                    "$options": "i",
                }
            }

    search_clause = None
    if search:
        search_clause = {
            "$or": [
                {"company": {"$regex": search, "$options": "i"}},
                {"role": {"$regex": search, "$options": "i"}},
                {"location": {"$regex": search, "$options": "i"}},
            ]
        }

    clauses = [c for c in (status_clause, search_clause) if c]
    if len(clauses) == 1:
        query = clauses[0]
    elif len(clauses) > 1:
        query = {"$and": clauses}
    
    # DEBUG: Log the query being used
    print(f"[DEBUG CDC GET_ALL_NOTIFICATIONS] Query: {query}")
    
    # Get total count
    total = drives.count_documents(query)
    
    print(f"[DEBUG CDC GET_ALL_NOTIFICATIONS] Found {total} total drives")
    
    # Get paginated results
    skip = (page - 1) * limit
    notifications_list = list(drives.find(query)\
        .sort("createdAt", -1)\
        .skip(skip)\
        .limit(limit))
    
    print(f"[DEBUG CDC GET_ALL_NOTIFICATIONS] Returning {len(notifications_list)} drives after pagination")
    
    # Convert to response format
    notifications_result = [notification_helper(n) for n in notifications_list]
    
    return {
        "success": True,
        "data": {
            "notifications": notifications_result,
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "pages": (total + limit - 1) // limit
            }
        }
    }


# ==================== APPROVAL ENDPOINTS (CDC DIRECTOR ONLY) ====================
# NOTE: These MUST come before /{notification_id} routes for proper path matching

@router.get("/pending-approvals", response_model=dict)
def get_pending_approvals(
    current_user: dict = Depends(require_cdc_director)
):
    """
    Get all drives pending approval
    Protected route - requires CDC Director authentication
    """
    try:
        # Query drives with status "Pending Approval"
        pending_drives = list(drives.find({"status": "Pending Approval"}).sort("createdAt", -1))
        
        # Convert to response format
        result = [notification_helper(drive) for drive in pending_drives]
        
        print(f"[INFO] Retrieved {len(result)} pending approvals for director {current_user['email']}")
        
        return {
            "success": True,
            "data": {
                "pendingApprovals": result,
                "total": len(result)
            }
        }
    except Exception as e:
        print(f"[ERROR] Get pending approvals failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch pending approvals: {str(e)}")


@router.post("/{notification_id}/approval", response_model=dict)
def process_drive_approval(
    notification_id: str,
    approval_data: ApprovalRequest,
    current_user: dict = Depends(require_cdc_director)
):
    """
    Approve or reject a drive concept
    Protected route - requires CDC Director authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Find the drive
    drive = drives.find_one({"_id": obj_id})
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    # Check if drive is pending approval
    current_status = drive.get("status", "").lower()
    if current_status != "pending approval":
        raise HTTPException(
            status_code=400, 
            detail=f"Drive is not pending approval. Current status: {drive.get('status')}"
        )
    
    # Validate rejection has a reason
    if approval_data.action == "reject" and not approval_data.reason:
        raise HTTPException(status_code=400, detail="Rejection reason is required")
    
    # Prepare update data
    update_data = {
        "updatedAt": datetime.now()
    }
    
    pending_action = str(drive.get("pendingAction") or "").strip().lower()
    if not pending_action:
        pending_action = str((drive.get("approvalRequest") or {}).get("requestType") or "").strip().lower()
    approval_request = drive.get("approvalRequest") or {}

    if approval_data.action == "approve":
        update_data["status"] = "Closed" if pending_action == "close" else "Active"
        update_data["approvedBy"] = current_user["email"]
        update_data["approvedAt"] = datetime.now()
        update_data["pendingAction"] = None
        update_data["approvalRequest"] = None
        update_data["rejectionReason"] = None
        update_data["rejectedBy"] = None
        update_data["rejectedAt"] = None
        update_data["rejectionContext"] = None
        new_status = update_data["status"]
        message = "Drive approved successfully"

        # Apply deferred edit content only after director approval (A1)
        if pending_action == "update":
            proposed = approval_request.get("proposedUpdate")
            if isinstance(proposed, dict) and proposed:
                # Never re-apply pending metadata from the proposal
                for key in ("status", "pendingAction", "approvalRequest", "isExpired"):
                    proposed.pop(key, None)
                update_data.update(proposed)
            else:
                after_snapshot = approval_request.get("afterSnapshot")
                update_data.update(snapshot_to_drive_fields(after_snapshot))
            update_data["status"] = "Active"
            update_data["isExpired"] = False
            new_status = "Active"
        
        if pending_action == "close":
            try:
                delete_drive_calendar_events(notification_id)
                print(f"[INFO] Deleted calendar events for closed drive {notification_id}")
            except Exception as e:
                print(f"[WARNING] Failed to delete calendar events for closed drive: {str(e)}")
        elif pending_action != "update":
            # Create calendar events for eligible students on *create* approval only
            try:
                criteria = (update_data.get("eligibilityCriteria")
                            or drive.get("eligibilityCriteria", {}))
                eligible_emails = []
                
                if criteria:
                    valid_profiles = list(profiles.find({
                        "$or": [
                            {"rollno": {"$exists": True, "$ne": ""}},
                            {"rollNo": {"$exists": True, "$ne": ""}},
                        ],
                        "branch": {"$exists": True, "$ne": ""},
                        "cgpa": {"$exists": True}
                    }))
                    
                    for profile in valid_profiles:
                        if is_eligible(profile, criteria):
                            student_email = profile.get("email")
                            if student_email:
                                eligible_emails.append(student_email)
                else:
                    all_profiles = profiles.find(
                        {
                            "$or": [
                                {"rollno": {"$exists": True, "$ne": ""}},
                                {"rollNo": {"$exists": True, "$ne": ""}},
                            ]
                        },
                        {"email": 1}
                    )
                    eligible_emails = [p.get("email") for p in all_profiles if p.get("email")]
                
                if eligible_emails:
                    # Merge approved fields into drive for calendar title/date
                    drive_for_calendar = {**drive, **update_data}
                    create_calendar_events_for_drive(drive_for_calendar, eligible_emails)
                    print(f"[INFO] Created calendar events for {len(eligible_emails)} eligible students")
            except Exception as e:
                print(f"[WARNING] Failed to create calendar events: {str(e)}")
        
    elif approval_data.action == "reject":
        update_data["rejectedBy"] = current_user["email"]
        update_data["rejectedAt"] = datetime.now()
        update_data["rejectionReason"] = approval_data.reason
        update_data["rejectionContext"] = pending_action or "create"
        update_data["pendingAction"] = None
        update_data["approvalRequest"] = None

        if pending_action == "update":
            # Content was never mutated live; return to Active as published,
            # but keep rejectionReason so CDC sees red "needs correction" state
            # and director Rejected counts include this decision.
            update_data["status"] = "Active"
            update_data["isExpired"] = False
            new_status = "Active"
            message = "Edit rejected; drive restored to Active with previous content"
        elif pending_action == "close":
            update_data["status"] = "Active"
            update_data["isExpired"] = False
            new_status = "Active"
            message = "Close request rejected; drive remains Active"
        else:
            # Create / resubmit rejection — not visible to students
            update_data["status"] = "Rejected"
            new_status = "Rejected"
            message = "Drive rejected successfully"

    # Preserve every director decision version (before clearing approvalRequest)
    history_entry = build_approval_history_entry(
        drive=drive,
        approval_request=approval_request,
        action=approval_data.action,
        pending_action=pending_action or "create",
        decided_by=current_user["email"],
        reason=approval_data.reason if approval_data.action == "reject" else None,
        resulting_status=new_status,
    )

    # Update the drive + append immutable history
    drives.update_one(
        {"_id": obj_id},
        {
            "$set": update_data,
            "$push": {"approvalHistory": history_entry},
        },
    )
    
    # Get updated drive
    updated_drive = drives.find_one({"_id": obj_id})
    
    # Create activity log
    activity_log = {
        "type": "drive_approval",
        "action": approval_data.action,
        "driveId": notification_id,
        "driveName": f"{drive.get('company')} - {drive.get('role')}",
        "performedBy": current_user["email"],
        "reason": approval_data.reason if approval_data.action == "reject" else None,
        "decisionId": history_entry.get("id"),
        "timestamp": datetime.now()
    }
    notifications.insert_one(activity_log)

    # Notify the CDC member who owns the drive (approve + reject)
    owner_email = drive.get("announcedBy") or drive.get("createdBy") or drive.get("cdcMember")
    if owner_email and approval_data.action in {"approve", "reject"}:
        company = drive.get("company") or "Drive"
        role = drive.get("role") or drive.get("jobRole") or ""
        context_label = {
            "update": "edit request",
            "close": "close request",
            "create": "drive submission",
        }.get(pending_action or "create", "drive submission")
        if approval_data.action == "reject":
            title = f"Drive {context_label} rejected"
            message = (
                f"Director rejected the {context_label} for {company}"
                + (f" — {role}" if role else "")
                + f". Reason: {approval_data.reason}"
            )
            ntype = "drive_rejection"
        else:
            title = f"Drive {context_label} approved"
            message = (
                f"Director approved the {context_label} for {company}"
                + (f" — {role}" if role else "")
                + f". Status is now {new_status}."
            )
            ntype = "drive_approval"
        notifications.insert_one({
            "email": owner_email,
            "title": title,
            "message": message,
            "type": ntype,
            "isRead": False,
            "createdAt": datetime.now(),
            "meta": {
                "driveId": notification_id,
                "rejectionReason": approval_data.reason if approval_data.action == "reject" else None,
                "rejectionContext": pending_action or "create",
                "status": new_status,
            },
        })
    
    print(f"[INFO] Drive {notification_id} {approval_data.action}d by {current_user['email']}")
    
    return {
        "success": True,
        "message": message,
        "data": notification_helper(updated_drive)
    }


# ==================== STANDARD CRUD ENDPOINTS ====================

@router.get("/approval-decisions", response_model=dict)
def get_approval_decisions(
    action: Optional[str] = Query(None, description="approve | reject | submit"),
    current_user: dict = Depends(require_cdc_director),
):
    """
    Cumulative director history — counts only grow.
    Sources: drive.approvalHistory (snapshots) + notifications activity log (all past actions).
    """
    wanted = str(action or "").strip().lower()
    if wanted in {"approved", "approve", "active"}:
        wanted = "approve"
    elif wanted in {"rejected", "reject"}:
        wanted = "reject"
    elif wanted in {"submit", "submitted", "pending", "submission"}:
        wanted = "submit"
    elif wanted:
        raise HTTPException(status_code=400, detail="action must be approve, reject, or submit")

    decisions_by_key = {}

    def upsert(entry: dict):
        serialized = serialize_approval_decision(entry) if "decisionAction" not in entry else entry
        # Prefer richer snapshot payloads when merging duplicates
        key = (
            serialized.get("id")
            or f"{serialized.get('driveId')}|{serialized.get('decisionAction')}|{serialized.get('decidedAt')}"
        )
        existing = decisions_by_key.get(key)
        if not existing:
            decisions_by_key[key] = serialized
            return
        existing_req = existing.get("approvalRequest") or {}
        new_req = serialized.get("approvalRequest") or {}
        if (new_req.get("beforeSnapshot") or new_req.get("afterSnapshot")) and not (
            existing_req.get("beforeSnapshot") or existing_req.get("afterSnapshot")
        ):
            decisions_by_key[key] = serialized

    # 1) Immutable per-drive approvalHistory (has before/after when available)
    for drive in drives.find({"approvalHistory.0": {"$exists": True}}, {
        "approvalHistory": 1, "company": 1, "role": 1, "announcedBy": 1, "createdBy": 1, "deadline": 1,
    }):
        for entry in (drive.get("approvalHistory") or []):
            if not isinstance(entry, dict):
                continue
            entry_action = str(entry.get("action") or "").strip().lower()
            if wanted and entry_action != wanted:
                continue
            upsert({
                **entry,
                "driveId": entry.get("driveId") or str(drive.get("_id")),
                "company": entry.get("company") or drive.get("company") or "",
                "jobRole": entry.get("jobRole") or drive.get("role") or "",
                "cdcMember": entry.get("cdcMember") or drive.get("announcedBy") or drive.get("createdBy") or "",
                "applicationDeadline": entry.get("applicationDeadline") or drive.get("deadline"),
            })

    # 2) Activity log — every approve/reject/submit ever recorded (cumulative)
    activity_types = ["drive_approval", "drive_submission"]
    for doc in notifications.find({"type": {"$in": activity_types}}).sort("timestamp", -1):
        doc_type = str(doc.get("type") or "")
        entry_action = str(doc.get("action") or "").strip().lower()
        if doc_type == "drive_submission":
            entry_action = "submit"
        if entry_action not in {"approve", "reject", "submit"}:
            continue

        drive_id = str(doc.get("driveId") or "")
        drive = None
        if drive_id and ObjectId.is_valid(drive_id):
            drive = drives.find_one({"_id": ObjectId(drive_id)})

        # Attach snapshots from matching approvalHistory when possible
        before_snapshot = doc.get("beforeSnapshot")
        after_snapshot = doc.get("afterSnapshot")
        changed_fields = doc.get("changedFields") or []
        request_type = doc.get("requestType") or "create"
        if drive and isinstance(drive.get("approvalHistory"), list):
            decision_id = doc.get("decisionId")
            for hist in drive.get("approvalHistory") or []:
                if decision_id and hist.get("id") == decision_id:
                    before_snapshot = hist.get("beforeSnapshot") or before_snapshot
                    after_snapshot = hist.get("afterSnapshot") or after_snapshot
                    changed_fields = hist.get("changedFields") or changed_fields
                    request_type = hist.get("requestType") or request_type
                    break

        if not after_snapshot and drive:
            after_snapshot = build_approval_snapshot(drive)

        name_parts = str(doc.get("driveName") or "").split(" - ", 1)
        company = (drive or {}).get("company") or (name_parts[0] if name_parts else "")
        job_role = (drive or {}).get("role") or (name_parts[1] if len(name_parts) > 1 else "")
        decided_at = doc.get("timestamp") or doc.get("createdAt")

        # Backfill implied submissions for older approve/reject (before filtering by wanted)
        if entry_action in {"approve", "reject"} and wanted in {"", "submit"}:
            upsert(serialize_approval_decision({
                "id": f"submit-implied-{doc.get('decisionId') or doc.get('_id')}",
                "driveId": drive_id,
                "action": "submit",
                "requestType": request_type,
                "reason": None,
                "decidedBy": doc.get("performedBy"),
                "decidedAt": decided_at,
                "resultingStatus": "Pending Approval",
                "company": company,
                "jobRole": job_role,
                "cdcMember": (drive or {}).get("announcedBy") or (drive or {}).get("createdBy") or doc.get("performedBy"),
                "applicationDeadline": (drive or {}).get("deadline"),
                "submittedBy": (drive or {}).get("announcedBy") or (drive or {}).get("createdBy") or doc.get("performedBy"),
                "submittedAt": decided_at,
                "beforeSnapshot": before_snapshot,
                "afterSnapshot": after_snapshot,
                "changedFields": changed_fields,
                "changedFieldCount": len(changed_fields) if isinstance(changed_fields, list) else 0,
            }))

        if wanted and entry_action != wanted:
            continue

        upsert(serialize_approval_decision({
            "id": doc.get("decisionId") or str(doc.get("_id")),
            "driveId": drive_id,
            "action": entry_action if entry_action != "submit" else "submit",
            "requestType": request_type,
            "reason": doc.get("reason"),
            "decidedBy": doc.get("performedBy"),
            "decidedAt": decided_at,
            "resultingStatus": {
                "approve": "Active",
                "reject": "Rejected",
                "submit": "Pending Approval",
            }.get(entry_action, ""),
            "company": company,
            "jobRole": job_role,
            "cdcMember": (drive or {}).get("announcedBy") or (drive or {}).get("createdBy") or doc.get("performedBy"),
            "applicationDeadline": (drive or {}).get("deadline"),
            "submittedBy": doc.get("performedBy"),
            "submittedAt": decided_at,
            "beforeSnapshot": before_snapshot,
            "afterSnapshot": after_snapshot,
            "changedFields": changed_fields,
            "changedFieldCount": len(changed_fields) if isinstance(changed_fields, list) else 0,
        }))

    # 3) Director-created auto-approvals (never went through Pending) — backfill Approved list
    if wanted in {"", "approve"}:
        approved_drive_ids = {
            str(d.get("driveId") or "")
            for d in decisions_by_key.values()
            if str(d.get("decisionAction") or "").lower() == "approve"
        }
        for drive in drives.find(
            {
                "approvedBy": {"$exists": True, "$nin": [None, ""]},
                "status": {"$in": ["Active", "Closed"]},
            },
            {
                "company": 1,
                "role": 1,
                "announcedBy": 1,
                "createdBy": 1,
                "deadline": 1,
                "approvedBy": 1,
                "approvedAt": 1,
                "createdAt": 1,
                "eligibilityCriteria": 1,
                "jobDescription": 1,
                "location": 1,
                "package": 1,
                "selectionProcess": 1,
                "status": 1,
                "approvalHistory": 1,
            },
        ):
            drive_id = str(drive.get("_id"))
            if not drive_id or drive_id in approved_drive_ids:
                continue

            after_snapshot = build_approval_snapshot(drive)
            decided_at = drive.get("approvedAt") or drive.get("createdAt") or datetime.now()
            creator = drive.get("announcedBy") or drive.get("createdBy") or drive.get("approvedBy")
            is_director_self_approve = (
                str(creator or "").strip().lower()
                == str(drive.get("approvedBy") or "").strip().lower()
            )
            upsert(serialize_approval_decision({
                "id": f"director-create-{drive_id}",
                "driveId": drive_id,
                "action": "approve",
                "requestType": "director_create" if is_director_self_approve else "create",
                "reason": None,
                "decidedBy": drive.get("approvedBy") or creator,
                "decidedAt": decided_at,
                "resultingStatus": "Active",
                "company": drive.get("company") or "",
                "jobRole": drive.get("role") or "",
                "cdcMember": creator,
                "applicationDeadline": drive.get("deadline"),
                "submittedBy": creator,
                "submittedAt": drive.get("createdAt") or decided_at,
                "beforeSnapshot": None,
                "afterSnapshot": after_snapshot,
                "changedFields": [],
                "changedFieldCount": 0,
            }))

    # Fix serialize for submit action — status chip
    decisions = list(decisions_by_key.values())
    for item in decisions:
        if str(item.get("decisionAction") or "").lower() == "submit":
            item["status"] = "Pending Approval"

    if wanted:
        decisions = [
            d for d in decisions
            if str(d.get("decisionAction") or "").lower() == wanted
        ]

    decisions.sort(key=lambda item: str(item.get("decidedAt") or item.get("updatedAt") or ""), reverse=True)

    return {
        "success": True,
        "data": {
            "notifications": decisions,
            "pagination": {
                "total": len(decisions),
                "page": 1,
                "limit": len(decisions) or 1,
                "pages": 1,
            },
        },
    }


@router.get("/{notification_id}", response_model=dict)
def get_notification_by_id(
    notification_id: str,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Get single job notification by ID
    Protected route - requires authentication
    """
    try:
        drive = drives.find_one({"_id": ObjectId(notification_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    if not drive:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    return {
        "success": True,
        "data": notification_helper(drive)
    }


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_notification(
    notification_data: JobNotificationCreate,
    submit_for_approval: bool = Query(False, description="Submit for approval instead of saving as draft/active"),
    current_user: dict = Depends(require_cdc_member)
):
    """
    Create new job notification (placement drive)
    Protected route - requires authentication
    
    If submit_for_approval=True, status will be set to "Pending Approval" for members.
    For CDS directors, new drives are auto-approved and move directly to Active.
    """
    try:
        is_director = current_user.get("role") == "cdc_director"

        # Override status if submitting for approval; honor Draft saves
        data_dict = notification_data.model_dump(exclude={"cdcMember", "dateCreated"})
        requested_status = str(data_dict.get("status") or "Active").strip()
        if submit_for_approval:
            data_dict["status"] = "Active" if is_director else "Pending Approval"
        elif requested_status == "Draft":
            data_dict["status"] = "Draft"
        elif is_director:
            data_dict["status"] = "Active"
        
        # Transform to drives format
        drive_doc = transform_to_drive_format(data_dict, current_user["email"])
        
        # Insert into drives collection
        result = drives.insert_one(drive_doc)

        if is_director and drive_doc.get("status") != "Draft":
            provisional = drives.find_one({"_id": result.inserted_id}) or drive_doc
            decided_at = datetime.now()
            after_snapshot = build_approval_snapshot({**provisional, "status": "Active"})
            history_entry = build_approval_history_entry(
                drive={**provisional, "_id": result.inserted_id, "status": "Active"},
                approval_request={
                    "requestType": "director_create",
                    "submittedBy": current_user["email"],
                    "submittedAt": provisional.get("createdAt") or decided_at,
                    "beforeSnapshot": None,
                    "afterSnapshot": after_snapshot,
                    "changedFields": [],
                },
                action="approve",
                pending_action="director_create",
                decided_by=current_user["email"],
                reason=None,
                resulting_status="Active",
            )
            drives.update_one(
                {"_id": result.inserted_id},
                {
                    "$set": {
                        "status": "Active",
                        "approvedBy": current_user["email"],
                        "approvedAt": decided_at,
                        "approvalRequest": None,
                        "pendingAction": None,
                        "updatedAt": decided_at,
                    },
                    "$push": {"approvalHistory": history_entry},
                },
            )
            notifications.insert_one({
                "type": "drive_approval",
                "action": "approve",
                "driveId": str(result.inserted_id),
                "driveName": f"{provisional.get('company')} - {provisional.get('role')}",
                "performedBy": current_user["email"],
                "reason": None,
                "decisionId": history_entry.get("id"),
                "requestType": "director_create",
                "timestamp": decided_at,
                "afterSnapshot": after_snapshot,
                "changedFields": [],
            })
        
        # Get created drive
        created_drive = drives.find_one({"_id": result.inserted_id})

        if submit_for_approval and not is_director:
            after_snapshot = build_approval_snapshot({
                **created_drive,
                "status": "Active"
            })
            approval_request = build_approval_request_payload(
                request_type="create",
                submitted_by=current_user["email"],
                before_snapshot=None,
                after_snapshot=after_snapshot
            )
            drives.update_one(
                {"_id": result.inserted_id},
                {"$set": {"approvalRequest": approval_request, "pendingAction": "create", "updatedAt": datetime.now()}}
            )
            created_drive = drives.find_one({"_id": result.inserted_id})
            log_drive_submission_activity(
                drive_id=str(result.inserted_id),
                drive=created_drive or drive_doc,
                request_type="create",
                performed_by=current_user["email"],
                approval_request=approval_request,
            )
        
        # Create calendar events for eligible students (only if not pending approval)
        if created_drive.get("status") != "Pending Approval":
            try:
                criteria = created_drive.get("eligibilityCriteria", {})
                
                # Get eligible student emails
                eligible_emails = []
                if criteria:
                    # Get eligible students based on criteria
                    valid_profiles = list(profiles.find({
                        "rollno": {"$exists": True, "$ne": ""},
                        "branch": {"$exists": True, "$ne": ""},
                        "cgpa": {"$exists": True}
                    }))
                    
                    for profile in valid_profiles:
                        if is_eligible(profile, criteria):
                            student_email = profile.get("email")
                            if student_email:
                                eligible_emails.append(student_email)
                else:
                    # No criteria - all students are eligible
                    all_profiles = profiles.find(
                        {"rollno": {"$exists": True, "$ne": ""}},
                        {"email": 1}
                    )
                    eligible_emails = [p.get("email") for p in all_profiles if p.get("email")]
                
                # Create calendar events
                if eligible_emails:
                    create_calendar_events_for_drive(created_drive, eligible_emails)
                    print(f"[INFO] Created calendar events for {len(eligible_emails)} eligible students")
            except Exception as e:
                # Don't fail drive creation if calendar events fail
                print(f"[WARNING] Failed to create calendar events: {str(e)}")
        
        return {
            "success": True,
            "data": notification_helper(created_drive),
            "message": "Job notification created successfully"
        }
    except Exception as e:
        print(f"[ERROR] Create notification failed: {str(e)}")
        print(f"[DEBUG] Received data: {notification_data}")
        raise


@router.put("/{notification_id}", response_model=dict)
def update_notification(
    notification_id: str,
    notification_data: JobNotificationUpdate,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Update existing job notification
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Check if drive exists
    existing = drives.find_one({"_id": obj_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Prepare update data (exclude None values)
    update_dict = {k: v for k, v in notification_data.model_dump().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    # Map notification fields to drives fields
    drive_update = {}
    if "company" in update_dict:
        drive_update["company"] = update_dict["company"]
    if "jobRole" in update_dict:
        drive_update["role"] = update_dict["jobRole"]
    if "jobDescription" in update_dict:
        drive_update["description"] = _sanitize_whatsapp_markdown(update_dict["jobDescription"])
    if "driveCategory" in update_dict:
        drive_update["driveCategory"] = update_dict["driveCategory"]
    if "jobType" in update_dict:
        drive_update["jobType"] = update_dict["jobType"]
    if "location" in update_dict:
        drive_update["location"] = normalize_locations(update_dict["location"])
    if "salaryRange" in update_dict:
        salary_meta = parse_salary_range(update_dict["salaryRange"])
        ctc = float(salary_meta.get("ctc") or 0)
        drive_update["ctc"] = ctc
        drive_update["ctcMin"] = float(salary_meta.get("min") or 0)
        drive_update["ctcMax"] = float(salary_meta.get("max") or 0)
        drive_update["ctcCurrency"] = salary_meta.get("currency") or "INR"
        drive_update["ctcUnit"] = salary_meta.get("unit") or "LPA"
        drive_update["ctcBreakdown"] = {
            "base": ctc,
            "bonus": 0,
            "other": 0,
            "min": float(salary_meta.get("min") or 0),
            "max": float(salary_meta.get("max") or 0),
            "currency": salary_meta.get("currency") or "INR",
            "unit": salary_meta.get("unit") or "LPA",
        }
    if "applicationDeadline" in update_dict:
        drive_update["deadline"] = update_dict["applicationDeadline"]
    if "status" in update_dict:
        drive_update["status"] = update_dict["status"]
        drive_update["isExpired"] = update_dict["status"] in ["Closed", "Expired"]
    if "pendingAction" in update_dict:
        drive_update["pendingAction"] = update_dict["pendingAction"]
    if "requiredSkills" in update_dict:
        drive_update["requiredSkills"] = update_dict["requiredSkills"]
    if "benefits" in update_dict:
        drive_update["benefits"] = update_dict["benefits"]
    if "requirements" in update_dict:
        drive_update["requiredSkills"] = update_dict["requirements"].split(",") if update_dict["requirements"] else []
    if "eligibilityCriteria" in update_dict:
        drive_update["eligibilityCriteria"] = normalize_eligibility_criteria(
            update_dict["eligibilityCriteria"] or {}
        )
    if "requiredDocuments" in update_dict:
        drive_update["requiredDocuments"] = normalize_required_documents(
            update_dict["requiredDocuments"]
        )
    if "selectionProcess" in update_dict:
        # D6 — always persist as string[]
        drive_update["selectionProcess"] = normalize_selection_process(
            update_dict["selectionProcess"]
        ) or ["Resume Screening", "Technical Interview", "HR Interview"]
    if "contactDetails" in update_dict:
        drive_update["contactDetails"] = update_dict["contactDetails"]
    if "contactName" in update_dict:
        drive_update["contactName"] = update_dict["contactName"]
    if "contactDesignation" in update_dict:
        drive_update["contactDesignation"] = update_dict["contactDesignation"]
    if "contactEmail" in update_dict:
        drive_update["contactEmail"] = update_dict["contactEmail"]
    if "contactPhone" in update_dict:
        drive_update["contactPhone"] = update_dict["contactPhone"]
    if "contactOfficeHours" in update_dict:
        drive_update["contactOfficeHours"] = update_dict["contactOfficeHours"]
    if "cdcMember" in update_dict:
        drive_update["announcedBy"] = update_dict["cdcMember"]
    if "applyType" in update_dict:
        drive_update["applyType"] = str(update_dict["applyType"] or "INTERNAL").strip().upper() or "INTERNAL"
    if "externalApplyUrl" in update_dict:
        drive_update["externalApplyUrl"] = (update_dict["externalApplyUrl"] or "").strip() or None
    if "externalInstructions" in update_dict:
        drive_update["externalInstructions"] = (update_dict["externalInstructions"] or "").strip() or None
    if "requiresProof" in update_dict:
        drive_update["requiresProof"] = bool(update_dict["requiresProof"])
    
    drive_update["updatedAt"] = datetime.now()

    # Draft → Pending Approval (first-time submit of a server draft)
    if (
        existing.get("status") == "Draft"
        and str(drive_update.get("status") or "").strip() == "Pending Approval"
    ):
        after_snapshot = build_approval_snapshot({
            **existing,
            **{k: v for k, v in drive_update.items() if "." not in k},
            "status": "Active",
        })
        approval_request = build_approval_request_payload(
            request_type="create",
            submitted_by=current_user["email"],
            before_snapshot=None,
            after_snapshot=after_snapshot,
        )
        drive_update["pendingAction"] = "create"
        drive_update["approvalRequest"] = approval_request
        drive_update["rejectionReason"] = None
        drive_update["rejectedBy"] = None
        drive_update["rejectedAt"] = None
        drive_update["rejectionContext"] = None

    # Rejected drive resubmit → Pending Approval (create-style request)
    elif (
        existing.get("status") == "Rejected"
        and str(drive_update.get("status") or "").strip() == "Pending Approval"
    ):
        after_snapshot = build_approval_snapshot({
            **existing,
            **{k: v for k, v in drive_update.items() if "." not in k},
            "status": "Active",
        })
        content_proposal = {
            k: v for k, v in drive_update.items()
            if k not in {"status", "pendingAction", "approvalRequest", "isExpired",
                         "rejectionReason", "rejectedBy", "rejectedAt", "rejectionContext"}
        }
        approval_request = build_approval_request_payload(
            request_type="create",
            submitted_by=current_user["email"],
            before_snapshot=None,
            after_snapshot=after_snapshot,
        )
        approval_request["proposedUpdate"] = content_proposal
        drive_update = {
            **content_proposal,
            "status": "Pending Approval",
            "pendingAction": "create",
            "approvalRequest": approval_request,
            "rejectionReason": None,
            "rejectedBy": None,
            "rejectedAt": None,
            "rejectionContext": None,
            "updatedAt": datetime.now(),
        }

    # Published drives must go through director approval for edits.
    # Keep live Active content unchanged until approval (A1).
    elif existing.get("status") in ["Active", "Closed"]:
        existing_snapshot = build_approval_snapshot(existing)
        after_view = build_approval_snapshot({
            **existing,
            **{k: v for k, v in drive_update.items() if "." not in k},
            "status": "Active"
        })
        approval_request = build_approval_request_payload(
            request_type="update",
            submitted_by=current_user["email"],
            before_snapshot=existing_snapshot,
            after_snapshot=after_view
        )
        # Persist exact Mongo $set payload for apply-on-approve
        content_proposal = {
            k: v for k, v in drive_update.items()
            if k not in {"status", "pendingAction", "approvalRequest", "isExpired"}
        }
        approval_request["proposedUpdate"] = content_proposal

        drive_update = {
            "status": "Pending Approval",
            "pendingAction": "update",
            "approvalRequest": approval_request,
            # Clear prior rejection marker while a new approval is pending
            "rejectionReason": None,
            "rejectedBy": None,
            "rejectedAt": None,
            "rejectionContext": None,
            "updatedAt": datetime.now(),
        }
    
    # Check if deadline is being updated (only applies when not deferred)
    deadline_changed = False
    new_deadline = None
    if existing.get("status") not in ["Active", "Closed"] and "applicationDeadline" in update_dict:
        deadline_changed = True
        new_deadline = update_dict["applicationDeadline"]
    
    # Update in database
    old_process = normalize_selection_process(existing.get("selectionProcess"))
    drives.update_one(
        {"_id": obj_id},
        {"$set": drive_update}
    )
    
    # Get updated drive
    updated_drive = drives.find_one({"_id": obj_id})

    # Rematerialize applicant round progress when selection process changes (non-deferred updates)
    new_process = normalize_selection_process(updated_drive.get("selectionProcess"))
    if (
        "selectionProcess" in drive_update
        and new_process
        and new_process != old_process
        and str(updated_drive.get("status") or "").strip() != "Pending Approval"
    ):
        try:
            rematerialized = 0
            for app in applications.find({"driveId": str(obj_id)}):
                old_progress = app.get("roundProgress") or []
                by_name = {
                    str(r.get("roundName") or r.get("name") or "").strip().lower(): r
                    for r in old_progress
                    if isinstance(r, dict)
                }
                rebuilt = []
                for idx, round_name in enumerate(new_process):
                    prev = by_name.get(str(round_name).strip().lower())
                    if prev:
                        rebuilt.append({
                            **prev,
                            "roundName": round_name,
                            "order": idx,
                        })
                    else:
                        rebuilt.append({
                            "roundName": round_name,
                            "order": idx,
                            "status": "pending",
                        })
                current_round = app.get("currentRound")
                if current_round and current_round not in new_process:
                    # Prefer first pending/new round or last known matching index
                    current_round = new_process[0]
                applications.update_one(
                    {"_id": app["_id"]},
                    {
                        "$set": {
                            "roundProgress": rebuilt,
                            "currentRound": current_round or (new_process[0] if new_process else None),
                            "updatedAt": datetime.now(),
                        }
                    },
                )
                rematerialized += 1
            print(f"[INFO] Rematerialized roundProgress for {rematerialized} apps on drive {notification_id}")
        except Exception as e:
            print(f"[WARNING] Failed to rematerialize rounds for drive {notification_id}: {e}")

    # Cumulative submission history whenever a request enters Pending Approval
    if str(updated_drive.get("status") or "").strip() == "Pending Approval":
        log_drive_submission_activity(
            drive_id=str(obj_id),
            drive=updated_drive,
            request_type=str(updated_drive.get("pendingAction") or "create"),
            performed_by=current_user["email"],
            approval_request=updated_drive.get("approvalRequest") or {},
        )
    
    # If drive is closed or expired, remove associated student applications
    resulting_status = str(
        drive_update.get("status") or updated_drive.get("status") or ""
    ).strip().lower()
    if resulting_status in ["closed", "expired"]:
        try:
            deleted = applications.delete_many({"driveId": str(obj_id)})
            print(f"[INFO] Removed {deleted.deleted_count} applications for closed/expired drive {notification_id}")
        except Exception as e:
            print(f"[WARNING] Failed to remove applications for drive {notification_id}: {e}")
    
    # Update calendar events if deadline changed
    if deadline_changed and new_deadline:
        try:
            company = updated_drive.get("company", "Company")
            # Convert string to datetime if needed
            if isinstance(new_deadline, str):
                from datetime import datetime as dt
                new_deadline = dt.fromisoformat(new_deadline.replace('Z', '+00:00'))
                new_deadline = new_deadline.replace(tzinfo=None)
            
            update_drive_deadline_events(str(obj_id), new_deadline, company)
            print(f"[INFO] Updated calendar deadline events for drive {notification_id}")
        except Exception as e:
            print(f"[WARNING] Failed to update calendar events: {str(e)}")
    
    return {
        "success": True,
        "data": notification_helper(updated_drive),
        "message": "Job notification updated successfully"
    }


@router.patch("/{notification_id}/status", response_model=dict)
def change_notification_status(
    notification_id: str,
    status_data: dict,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Change notification status (Active/Closed)
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Check if drive exists
    existing = drives.find_one({"_id": obj_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Get new status from request body
    new_status = status_data.get("status", "").lower()
    pending_action = str(status_data.get("pendingAction") or "").strip().lower()
    
    if not new_status:
        raise HTTPException(status_code=400, detail="Status field is required")
    
    # Validate status value
    valid_statuses = ["active", "closed", "draft", "expired", "pending approval"]
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
        )
    
    # Update status in drive
    drive_update = {
        "status": "Pending Approval" if new_status == "pending approval" else new_status.capitalize(),
        "isExpired": new_status in ["closed", "expired"],
        "updatedAt": datetime.now(),
        "pendingAction": pending_action or ("close" if new_status == "pending approval" else None)
    }

    if new_status == "pending approval":
        existing_snapshot = build_approval_snapshot(existing)
        after_status = "Closed" if (pending_action or "close") == "close" else "Active"
        after_snapshot = build_approval_snapshot({
            **existing,
            "status": after_status
        })
        drive_update["approvalRequest"] = build_approval_request_payload(
            request_type=pending_action or "close",
            submitted_by=current_user["email"],
            before_snapshot=existing_snapshot,
            after_snapshot=after_snapshot
        )
    else:
        drive_update["approvalRequest"] = None
    
    drives.update_one(
        {"_id": obj_id},
        {"$set": drive_update}
    )
    
    # Get updated drive
    updated_drive = drives.find_one({"_id": obj_id})

    if new_status == "pending approval":
        log_drive_submission_activity(
            drive_id=str(obj_id),
            drive=updated_drive or existing,
            request_type=str(drive_update.get("pendingAction") or "close"),
            performed_by=current_user["email"],
            approval_request=drive_update.get("approvalRequest") or {},
        )
    
    return {
        "success": True,
        "data": notification_helper(updated_drive),
        "message": f"Status updated to {new_status.capitalize()} successfully"
    }


@router.delete("/{notification_id}", response_model=dict)
def delete_notification(
    notification_id: str,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Delete job notification
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Check if drive exists
    existing = drives.find_one({"_id": obj_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Delete associated calendar events first
    try:
        delete_drive_calendar_events(str(obj_id))
        print(f"[INFO] Deleted calendar events for drive {notification_id}")
    except Exception as e:
        print(f"[WARNING] Failed to delete calendar events: {str(e)}")
    
    # Delete drive
    drives.delete_one({"_id": obj_id})
    
    # Also delete associated applications
    applications.delete_many({"driveId": str(obj_id)})
    
    return {
        "success": True,
        "message": "Job notification deleted successfully"
    }


@router.post("/{notification_id}/updates", response_model=dict)
def post_update(
    notification_id: str,
    update_data: PostUpdateRequest,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Post an update/announcement to a job notification
    Also creates notification records for students to see in their notifications page
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Check if drive exists
    existing = drives.find_one({"_id": obj_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Get drive details for notification
    company = existing.get("company", "Company")
    role = existing.get("role", "Position")
    
    # Create update item
    update_item = {
        "_id": str(uuid.uuid4()),
        "title": update_data.title,
        "description": update_data.description,
        "postedBy": current_user.get("email", "CDC Member"),
        "type": update_data.type,
        "timestamp": datetime.now()
    }
    
    # Add update to drive
    drives.update_one(
        {"_id": obj_id},
        {
            "$push": {"updates": update_item},
            "$set": {"updatedAt": datetime.now()}
        }
    )
    
    # Create notification for students about this update
    # Send to all eligible students (or all if no criteria)
    try:
        notification_title = f"{company} - {role}: {update_data.title}"
        notification_message = update_data.description
        action_url = f"/student/drives/{notification_id}"
        
        # Determine notification type based on update type
        notif_type = "info"
        if update_data.type == "deadline_change":
            notif_type = "warning"
        elif update_data.type == "status_change":
            notif_type = "info"
        elif update_data.type == "result":
            notif_type = "success"
        
        # Get eligibility criteria
        criteria = existing.get("eligibilityCriteria", {})
        
        if criteria:
            # Send to eligible students only
            valid_profiles = list(profiles.find({
                "rollno": {"$exists": True, "$ne": ""},
                "branch": {"$exists": True, "$ne": ""},
                "cgpa": {"$exists": True}
            }))
            
            eligible_count = 0
            for profile in valid_profiles:
                if is_eligible(profile, criteria):
                    student_email = profile.get("email")
                    if student_email:
                        create_student_notification(
                            email=student_email,
                            title=notification_title,
                            message=notification_message,
                            notification_type=notif_type,
                            category="drive",
                            related_id=str(obj_id),
                            action_url=action_url
                        )
                        eligible_count += 1
            
            print(f"[INFO] Created notifications for {eligible_count} eligible students")
        else:
            # No specific criteria - broadcast to all students
            create_student_notification(
                email="all",
                title=notification_title,
                message=notification_message,
                notification_type=notif_type,
                category="drive",
                related_id=str(obj_id),
                action_url=action_url
            )
            print(f"[INFO] Created broadcast notification for all students")
            
    except Exception as e:
        # Don't fail the update if notification creation fails
        print(f"[WARNING] Failed to create notifications for update: {str(e)}")
    
    # Get updated drive
    updated_drive = drives.find_one({"_id": obj_id})
    
    return {
        "success": True,
        "data": notification_helper(updated_drive),
        "message": "Update posted successfully"
    }


@router.post("/{notification_id}/send", response_model=dict)
def send_notification_to_students(
    notification_id: str,
    email_data: SendNotificationRequest,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Send notification to students based on recipient type
    Creates notification records in the notifications collection
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Check if drive exists
    drive = drives.find_one({"_id": obj_id})
    if not drive:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Get drive details for notification
    company = drive.get("company", "Company")
    role = drive.get("role", "Position")
    
    # Base notification details
    notification_title = email_data.subject or f"New Update: {company} - {role}"
    notification_message = email_data.message or "Check the drive for updates"
    action_url = f"/student/drives/{notification_id}"
    
    recipient_count = 0
    created_notifications = []
    
    try:
        if email_data.recipientType == "all":
            # Create a single broadcast notification for all students
            notification_id_created = create_student_notification(
                email="all",
                title=notification_title,
                message=notification_message,
                notification_type="info",
                category="drive",
                related_id=str(obj_id),
                action_url=action_url
            )
            created_notifications.append(notification_id_created)
            
            # Count all students for reporting
            recipient_count = profiles.count_documents({"rollno": {"$exists": True}})
            
        elif email_data.recipientType == "applied":
            # Get all students who applied to this drive
            applicant_list = list(applications.find({"driveId": str(obj_id)}))
            
            # Keep one notification per applicant, but link to the drive.
            applied_emails = set()
            for app in applicant_list:
                student_email = app.get("studentEmail") or app.get("email")
                if student_email:
                    applied_emails.add(student_email)
            
            # Create individual notifications for each applicant
            for email in applied_emails:
                notification_id_created = create_student_notification(
                    email=email,
                    title=notification_title,
                    message=notification_message,
                    notification_type="info",
                    category="drive",
                    related_id=str(obj_id),
                    action_url=action_url
                )
                created_notifications.append(notification_id_created)
            
            recipient_count = len(applied_emails)
            
        elif email_data.recipientType == "eligible":
            # Get eligibility criteria from drive
            criteria = drive.get("eligibilityCriteria", {})
            
            # Get all valid student profiles
            valid_profiles = list(profiles.find({
                "rollno": {"$exists": True, "$ne": ""},
                "branch": {"$exists": True, "$ne": ""},
                "cgpa": {"$exists": True}
            }))
            
            # Filter eligible students
            eligible_emails = set()
            for profile in valid_profiles:
                if is_eligible(profile, criteria):
                    # Get email from users collection
                    student_email = profile.get("email")
                    if student_email:
                        eligible_emails.add(student_email)
            
            # Create individual notifications for each eligible student
            for email in eligible_emails:
                notification_id_created = create_student_notification(
                    email=email,
                    title=notification_title,
                    message=notification_message,
                    notification_type="info",
                    category="drive",
                    related_id=str(obj_id),
                    action_url=action_url
                )
                created_notifications.append(notification_id_created)
            
            recipient_count = len(eligible_emails)
        
        print(f"[INFO] Created {len(created_notifications)} notifications for {recipient_count} students")
        
        return {
            "success": True,
            "message": f"Notification sent to {recipient_count} students",
            "data": {
                "recipientType": email_data.recipientType,
                "recipientCount": recipient_count,
                "subject": email_data.subject,
                "notificationsCreated": len(created_notifications)
            }
        }
        
    except Exception as e:
        print(f"[ERROR] Failed to send notifications: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to send notifications: {str(e)}"
        )


@router.get("/{notification_id}/applicants", response_model=dict)
def get_notification_applicants(
    notification_id: str,
    status: Optional[str] = Query(None, description="Filter by status"),
    search: Optional[str] = Query(None, description="Search by name or roll number"),
    current_user: dict = Depends(require_cdc_member)
):
    """
    Get list of applicants for a job notification
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Check if drive exists
    drive = drives.find_one({"_id": obj_id})
    if not drive:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Build query - applications may store driveId as string or ObjectId
    query = {
        "$or": [
            {"driveId": str(obj_id)},
            {"driveId": obj_id},
            {"notificationId": str(obj_id)},
            {"jobNotificationId": str(obj_id)},
        ]
    }
    if status:
        query = {"$and": [query, {"status": status}]}
    if search:
        search_clause = {
            "$or": [
                {"studentName": {"$regex": search, "$options": "i"}},
                {"rollNo": {"$regex": search, "$options": "i"}},
                {"rollno": {"$regex": search, "$options": "i"}},
                {"email": {"$regex": search, "$options": "i"}},
            ]
        }
        query = {"$and": [query, search_clause]}
    
    # DEBUG: Log query details
    print(f"[DEBUG GET_APPLICANTS] Fetching applicants:")
    print(f"  - Notification ID: {notification_id}")
    print(f"  - Query: {query}")
    
    # Get applicants - sort by appliedDate if exists, otherwise createdAt / appliedAt
    applicants_list = []
    for sort_key in ("appliedDate", "appliedAt", "createdAt", "updatedAt"):
        try:
            applicants_list = list(applications.find(query).sort(sort_key, -1))
            break
        except Exception:
            continue
    if not applicants_list:
        applicants_list = list(applications.find(query))
    
    # DEBUG: Log results
    print(f"[DEBUG GET_APPLICANTS] Found {len(applicants_list)} applicants")
    if len(applicants_list) > 0:
        print(f"[DEBUG GET_APPLICANTS] First applicant sample keys: {list(applicants_list[0].keys())}")
    
    # Convert to response format and join external proof tracks (if any)
    tracks_by_email = {}
    tracks_by_app_id = {}
    try:
        for track in external_application_tracks.find({"driveId": str(obj_id)}):
            email_key = str(track.get("email") or "").strip().lower()
            if email_key:
                tracks_by_email[email_key] = track
            app_id = str(track.get("applicationId") or "").strip()
            if app_id:
                tracks_by_app_id[app_id] = track
    except Exception as track_err:
        print(f"[DEBUG GET_APPLICANTS] track join skipped: {track_err}")
        tracks_by_email = {}
        tracks_by_app_id = {}

    serialized_applicants = []
    for app in applicants_list:
        app_id = str(app.get("_id"))
        clean = {k: v for k, v in app.items() if k != "_id"}
        clean["id"] = app_id
        # Normalize common student fields for the CDS table
        if not clean.get("studentName"):
            clean["studentName"] = clean.get("name") or clean.get("fullName") or "Unknown"
        if not clean.get("rollNo"):
            clean["rollNo"] = clean.get("rollno") or clean.get("rollNumber") or ""
        if not clean.get("currentRound"):
            clean["currentRound"] = "Applied"

        track = tracks_by_app_id.get(app_id) or tracks_by_email.get(str(clean.get("email") or "").strip().lower())
        if track:
            clean["externalTrackStatus"] = track.get("currentStatus") or clean.get("externalTrackStatus")
            clean["applicationRefId"] = track.get("applicationRefId") or clean.get("applicationRefId")
            clean["proofNote"] = track.get("proofNote") or clean.get("proofNote")
            clean["hasProofImage"] = bool(
                track.get("proofImagePath") or track.get("proofImageUrl") or clean.get("hasProofImage")
            )
            if track.get("proofImagePath") or track.get("proofImageUrl"):
                clean["proofImageUrl"] = (
                    f"/api/cdc/notifications/{notification_id}/external-proof/{str(track.get('_id'))}"
                )
            clean["externalTrackId"] = str(track.get("_id"))
        serialized_applicants.append(clean)
    
    return jsonable_encoder({
        "success": True,
        "data": {
            "applicants": serialized_applicants,
            "total": len(serialized_applicants)
        }
    })


@router.get("/{notification_id}/stats", response_model=dict)
def get_notification_stats(
    notification_id: str,
    current_user: dict = Depends(require_cdc_member)
):
    """
    Get comprehensive statistics for a job notification
    Returns: total eligible students, applied students, pending applications
    Protected route - requires authentication
    """
    try:
        obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")
    
    # Get the drive
    drive = drives.find_one({"_id": obj_id})
    if not drive:
        raise HTTPException(status_code=404, detail="Job notification not found")
    
    # Get eligibility criteria
    criteria = drive.get("eligibilityCriteria", {})
    
    # Get all valid student profiles (profiles with complete essential data)
    valid_profiles_query = {
        "$and": [
            {
                "$or": [
                    {"rollno": {"$exists": True, "$nin": [None, ""]}},
                    {"rollNo": {"$exists": True, "$nin": [None, ""]}},
                ]
            },
            {"branch": {"$exists": True, "$nin": [None, ""]}},
            {
                "$or": [
                    {"year": {"$exists": True, "$nin": [None, ""]}},
                    {"currentYear": {"$exists": True, "$nin": [None, ""]}},
                ]
            },
            {"cgpa": {"$exists": True, "$ne": None}},
        ]
    }
    
    all_valid_profiles = list(profiles.find(valid_profiles_query))
    
    # Count eligible students (shared eligibility SSOT)
    eligible_count = sum(1 for p in all_valid_profiles if is_eligible(p, criteria))

    eligible_branch_counts = {}
    for profile in all_valid_profiles:
        if not is_eligible(profile, criteria):
            continue
        branch_name = profile.get("branch") or "Other"
        eligible_branch_counts[branch_name] = eligible_branch_counts.get(branch_name, 0) + 1
    
    # Count applied students
    applied_count = applications.count_documents({"driveId": str(obj_id)})
    
    # Count pending applications (eligible but not applied)
    pending_count = max(0, eligible_count - applied_count)
    
    # Get application status breakdown
    status_counts = {}
    pipeline = [
        {"$match": {"driveId": str(obj_id)}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    for item in applications.aggregate(pipeline):
        status_counts[item["_id"]] = item["count"]

    applied_branch_counts = {}
    for app in applications.find({"driveId": str(obj_id)}):
        branch_name = app.get("branch") or "Other"
        applied_branch_counts[branch_name] = applied_branch_counts.get(branch_name, 0) + 1

    branch_names = sorted(set(eligible_branch_counts.keys()) | set(applied_branch_counts.keys()))
    branch_breakdown = {
        branch_name: {
            "eligible": eligible_branch_counts.get(branch_name, 0),
            "applied": applied_branch_counts.get(branch_name, 0)
        }
        for branch_name in branch_names
    }
    
    print(f"[DEBUG STATS] Drive: {drive.get('company')}")
    print(f"  - Total Eligible: {eligible_count}")
    print(f"  - Applied: {applied_count}")
    print(f"  - Pending: {pending_count}")
    print(f"  - Status Breakdown: {status_counts}")
    
    return {
        "success": True,
        "data": {
            "totalEligible": eligible_count,
            "totalApplied": applied_count,
            "pendingApplications": pending_count,
            "branchBreakdown": branch_breakdown,
            "statusBreakdown": {
                "applied": status_counts.get("applied", 0),
                "shortlisted": status_counts.get("shortlisted", 0),
                "interview": status_counts.get("interview", 0),
                "selected": status_counts.get("selected", 0),
                "rejected": status_counts.get("rejected", 0),
            }
        }
    }


@router.patch("/{notification_id}/applicants/{applicant_id}", response_model=dict)
def update_notification_applicant(
    notification_id: str,
    applicant_id: str,
    payload: ApplicantUpdateRequest,
    current_user: dict = Depends(require_cdc_member)
):
    """Update applicant round/status for a CDC drive (status + roundProgress + notify)."""
    try:
        notification_obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")

    try:
        applicant_obj_id = ObjectId(applicant_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid applicant ID format")

    drive = drives.find_one({"_id": notification_obj_id})
    if not drive:
        raise HTTPException(status_code=404, detail="Job notification not found")

    applicant = applications.find_one({"_id": applicant_obj_id, "driveId": str(notification_obj_id)})
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found for this drive")

    updated_applicant = apply_applicant_pipeline_update(
        applicant=applicant,
        drive=drive,
        status=payload.status,
        current_round=payload.currentRound,
        remarks=payload.remarks,
        updated_by=current_user.get("email"),
        notify=True,
    )

    if updated_applicant and "_id" in updated_applicant:
        updated_applicant["id"] = str(updated_applicant.pop("_id"))

    return {
        "success": True,
        "data": updated_applicant
    }


@router.post("/{notification_id}/applicants/bulk-update", response_model=dict)
def bulk_update_notification_applicants(
    notification_id: str,
    payload: ApplicantBulkUpdateRequest,
    current_user: dict = Depends(require_cdc_member)
):
    """Bulk update applicant round/status (status + roundProgress + notify each)."""
    try:
        notification_obj_id = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification ID format")

    drive = drives.find_one({"_id": notification_obj_id})
    if not drive:
        raise HTTPException(status_code=404, detail="Job notification not found")

    cleaned_ids = [str(item).strip() for item in (payload.applicantIds or []) if str(item).strip()]
    if not cleaned_ids:
        raise HTTPException(status_code=400, detail="No applicant IDs provided")

    applicant_obj_ids = []
    for item in cleaned_ids:
        try:
            applicant_obj_ids.append(ObjectId(item))
        except Exception:
            raise HTTPException(status_code=400, detail=f"Invalid applicant ID format: {item}")

    selection_rounds = normalize_selection_process(drive.get("selectionProcess"))
    target_round = str(payload.currentRound or "").strip()
    if not target_round:
        raise HTTPException(status_code=400, detail="currentRound is required")

    if selection_rounds:
        target_round_normalized = target_round.lower()
        round_index = next(
            (
                idx
                for idx, round_name in enumerate(selection_rounds)
                if str(round_name).strip().lower() == target_round_normalized
            ),
            None
        )
        if round_index is None:
            raise HTTPException(status_code=400, detail="currentRound is not part of this drive selection process")

    applicants_list = list(applications.find({
        "_id": {"$in": applicant_obj_ids},
        "driveId": str(notification_obj_id)
    }))
    if not applicants_list:
        raise HTTPException(status_code=404, detail="No matching applicants found for this drive")

    is_final_round = bool(selection_rounds) and round_index == len(selection_rounds) - 1
    normalized_status = "selected" if is_final_round else str(payload.status or "shortlisted").strip().lower()
    updated_count = 0
    for applicant in applicants_list:
        apply_applicant_pipeline_update(
            applicant=applicant,
            drive=drive,
            status=normalized_status,
            current_round=target_round,
            remarks=payload.remarks,
            updated_by=current_user.get("email"),
            notify=True,
        )
        updated_count += 1

    rejected_others_count = 0
    if is_final_round:
        previously_selected = applications.find({
            "driveId": str(notification_obj_id),
            "_id": {"$nin": applicant_obj_ids},
            "status": {"$regex": "^selected$", "$options": "i"},
        })
        for applicant in previously_selected:
            apply_applicant_pipeline_update(
                applicant=applicant,
                drive=drive,
                status="rejected",
                current_round=target_round,
                remarks=payload.remarks or "Not selected in final selection",
                updated_by=current_user.get("email"),
                notify=True,
            )
            rejected_others_count += 1

    if payload.rejectOthersInRound:
        others_cursor = applications.find({
            "driveId": str(notification_obj_id),
            "_id": {"$nin": applicant_obj_ids},
            "status": {"$nin": ["selected", "rejected", "withdrawn"]},
            "$or": [
                {"currentRound": {"$regex": f"^{re.escape(target_round)}$", "$options": "i"}},
                {"currentRound": {"$exists": False}},
                {"currentRound": None},
                {"currentRound": ""},
            ],
        })
        for other in others_cursor:
            apply_applicant_pipeline_update(
                applicant=other,
                drive=drive,
                status="rejected",
                current_round=target_round,
                remarks=payload.remarks or "Not advanced in this round",
                updated_by=current_user.get("email"),
                notify=True,
            )
            rejected_others_count += 1

    return {
        "success": True,
        "message": "Applicants updated successfully",
        "data": {
            "updatedCount": updated_count,
            "rejectedOthersCount": rejected_others_count,
            "currentRound": target_round,
            "status": normalized_status
        }
    }


# ----------------------------------
# EXTERNAL APPLICATION TRACKING (V1)
# ----------------------------------
class ExternalImportBody(BaseModel):
    listType: str = "applicants"  # applicants | shortlist | round_update | selected | rejected
    rows: List[Dict[str, Any]] = []


@router.get("/{notification_id}/external-funnel")
def get_external_funnel(notification_id: str, current_user: dict = Depends(require_cdc_member)):
    from shared.utils.external_tracking import compute_external_funnel

    try:
        funnel = compute_external_funnel(notification_id)
        return {"success": True, "data": funnel}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.get("/{notification_id}/external-proof/{track_id}")
def get_external_proof_image(
    notification_id: str,
    track_id: str,
    current_user: dict = Depends(require_cdc_member),
):
    """Serve student-uploaded email confirmation screenshot for CDS/Director review."""
    try:
        drive_oid = ObjectId(notification_id)
        track_oid = ObjectId(track_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id format")

    drive = drives.find_one({"_id": drive_oid})
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")

    track = external_application_tracks.find_one({"_id": track_oid, "driveId": str(drive_oid)})
    if not track:
        raise HTTPException(status_code=404, detail="Proof not found")

    path = track.get("proofImagePath")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Proof image file missing")

    return FileResponse(
        path,
        media_type=track.get("proofImageContentType") or "image/jpeg",
        filename=track.get("proofFileName") or "external-proof.jpg",
    )


@router.post("/{notification_id}/external-import")
def import_external_company_list(
    notification_id: str,
    body: ExternalImportBody,
    current_user: dict = Depends(require_cdc_member),
):
    from shared.utils.external_tracking import import_company_rows

    try:
        result = import_company_rows(
            notification_id,
            rows=body.rows or [],
            list_type=body.listType,
            uploaded_by=current_user.get("email") or "cdc",
        )
        return {"success": True, "data": result, "message": "Company list imported"}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


class ExternalManualStatusBody(BaseModel):
    email: Optional[str] = None
    rollNo: Optional[str] = None
    status: str
    currentRound: Optional[str] = None
    note: Optional[str] = None
    source: str = "TPO_MANUAL_ENTRY"


class ExternalReminderBody(BaseModel):
    hours: int = 24
    force: bool = False


@router.post("/{notification_id}/external-reminders")
def send_external_confirm_reminders(
    notification_id: str,
    body: ExternalReminderBody = ExternalReminderBody(),
    current_user: dict = Depends(require_cdc_member),
):
    from shared.utils.external_tracking import send_confirm_reminders_for_drive

    try:
        result = send_confirm_reminders_for_drive(
            notification_id, hours=body.hours, force=body.force
        )
        return {"success": True, "data": result, "message": f"Sent {result.get('sent', 0)} reminders"}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/{notification_id}/external-manual-status")
def external_manual_status(
    notification_id: str,
    body: ExternalManualStatusBody,
    current_user: dict = Depends(require_cdc_member),
):
    from shared.utils.external_tracking import manual_mark_student_status

    try:
        track = manual_mark_student_status(
            notification_id,
            email=body.email,
            roll_no=body.rollNo,
            status=body.status,
            current_round=body.currentRound,
            note=body.note,
            updated_by=current_user.get("email") or "cdc",
            source=body.source or "TPO_MANUAL_ENTRY",
        )
        return {"success": True, "data": track}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/{notification_id}/external-employer-token")
def create_employer_upload_token(
    notification_id: str,
    rotate: bool = Query(False),
    current_user: dict = Depends(require_cdc_member),
):
    from shared.utils.external_tracking import ensure_employer_upload_token

    try:
        data = ensure_employer_upload_token(notification_id, rotate=rotate)
        return {"success": True, "data": data}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/{notification_id}/external-ats-secret")
def create_ats_webhook_secret(
    notification_id: str,
    rotate: bool = Query(False),
    current_user: dict = Depends(require_cdc_member),
):
    from shared.utils.external_tracking import ensure_ats_webhook_secret

    try:
        data = ensure_ats_webhook_secret(notification_id, rotate=rotate)
        return {"success": True, "data": data}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/{notification_id}/external-export")
def export_external_tracking(
    notification_id: str,
    current_user: dict = Depends(require_cdc_member),
):
    from shared.utils.external_tracking import compute_external_funnel, export_external_tracks

    try:
        return {
            "success": True,
            "data": {
                "funnel": compute_external_funnel(notification_id),
                "rows": export_external_tracks(notification_id),
            },
        }
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
