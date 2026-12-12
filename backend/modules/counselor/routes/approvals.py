from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from bson import ObjectId
import re

from shared.core.database import users, profiles, audit_logs, notifications
from shared.middleware.auth import require_counselor
from shared.core.onboarding_contract import (
    STUDENT_ONBOARDING_STATUS,
    MANDATORY_REJECTION_REASON,
)

router = APIRouter(prefix="/api/counselor/approvals")


class StudentApprovalItem(BaseModel):
    id: Optional[str] = None
    email: str
    name: Optional[str] = None
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    rollNumber: Optional[str] = None
    admissionYear: Optional[int] = None
    passoutYear: Optional[int] = None
    programCode: Optional[str] = None
    branchName: Optional[str] = None
    collegeName: Optional[str] = None
    phone: Optional[str] = None
    counselorId: Optional[str] = None
    counselorEmail: Optional[str] = None
    profilePicture: Optional[str] = None
    onboardingStatus: Optional[str] = None
    studentEmailMeta: Optional[dict] = None
    status: str = "pending"
    decisionAt: Optional[datetime] = None
    decisionBy: Optional[str] = None
    rejectionReason: Optional[str] = None


class ApprovalActionRequest(BaseModel):
    studentEmail: str = Field(..., example="23bq1a4201@vvit.net")
    action: str = Field(..., description="approve|reject")
    rejectionReason: Optional[str] = None


class PersonalDataApprovalItem(BaseModel):
    id: Optional[str] = None
    email: str
    name: Optional[str]
    profile: Optional[dict]
    onboardingStatus: Optional[str]
    status: str = "pending"
    decisionAt: Optional[datetime] = None
    decisionBy: Optional[str] = None
    rejectionReason: Optional[str] = None


def _login_identity_snapshot(student: dict, profile: Optional[dict] = None) -> dict:
    """Fields typically available at first login / counselor selection — not full profile."""
    profile = profile if isinstance(profile, dict) else {}
    meta = student.get("studentEmailMeta") or profile.get("studentEmailMeta") or {}
    if not isinstance(meta, dict):
        meta = {}

    def _as_int(value):
        try:
            if value is None or value == "":
                return None
            return int(value)
        except Exception:
            return None

    photo = student.get("profilePicture") or student.get("profilePhoto") or profile.get("profilePhoto")
    if isinstance(photo, str) and photo.startswith("data:"):
        photo = None

    return {
        "email": student.get("email"),
        "name": student.get("name") or f"{student.get('firstName') or ''} {student.get('lastName') or ''}".strip() or None,
        "firstName": student.get("firstName") or profile.get("firstName"),
        "lastName": student.get("lastName") or profile.get("lastName"),
        "rollNumber": student.get("rollNumber") or profile.get("rollNumber") or profile.get("rollno"),
        "admissionYear": _as_int(student.get("admissionYear") or profile.get("admissionYear") or meta.get("admissionYear")),
        "passoutYear": _as_int(student.get("passoutYear") or profile.get("passoutYear") or meta.get("passoutYear")),
        "programCode": student.get("programCode") or profile.get("programCode") or meta.get("programCode") or student.get("branch") or profile.get("branch"),
        "branchName": student.get("branchName") or profile.get("branchName") or meta.get("branchName"),
        "collegeName": student.get("collegeName") or profile.get("collegeName") or meta.get("collegeName") or "VVIT",
        "phone": student.get("phone") or profile.get("phone"),
        "counselorId": str(student.get("counselorId") or profile.get("counselorId") or "") or None,
        "counselorEmail": student.get("counselorEmail") or profile.get("counselorEmail"),
        "profilePicture": photo if isinstance(photo, str) and photo.strip() else None,
        "onboardingStatus": student.get("onboardingStatus"),
        "studentEmailMeta": {
            "admissionYear": meta.get("admissionYear"),
            "passoutYear": meta.get("passoutYear"),
            "programCode": meta.get("programCode"),
            "branchName": meta.get("branchName"),
            "collegeName": meta.get("collegeName"),
        } if meta else None,
    }


def _resolve_current_counselor(current_user: dict):
    counselor = None
    sub = current_user.get("sub")
    if sub and ObjectId.is_valid(sub):
        counselor = users.find_one({"_id": ObjectId(sub), "role": "counselor"})
    if not counselor:
        counselor = users.find_one({"email": current_user.get("email"), "role": "counselor"})
    return counselor


def _sanitize_profile_doc(profile: dict):
    """Return a shallow copy of profile with non-serializable fields converted
    to JSON-friendly values and large fields removed for approval list payloads."""
    if not isinstance(profile, dict):
        return profile

    out = {}
    for k, v in profile.items():
        # Remove very large or sensitive fields
        if k in ("profilePhoto", "resumeUrl"):
            continue

        # Convert ObjectId to string
        try:
            if isinstance(v, ObjectId):
                out[k] = str(v)
                continue
        except Exception:
            pass

        out[k] = v

    return out


def _counselor_filter(counselor: dict):
    if not counselor:
        return {}

    counselor_id = str(counselor.get("_id"))
    counselor_email = counselor.get("email")
    return {
        "$or": [
            {"counselorId": counselor_id},
            {"counselorEmail": counselor_email},
            {"counselorDetails.id": counselor_id},
            {"counselorDetails.email": counselor_email},
        ]
    }


def _counselor_owns_student(counselor: dict, student: dict, profile: Optional[dict] = None) -> bool:
    """True when the student is assigned to this counselor (users or profiles mapping)."""
    if not counselor or not student:
        return False
    counselor_id = str(counselor.get("_id") or "")
    counselor_email = (counselor.get("email") or "").strip().lower()
    profile = profile if isinstance(profile, dict) else {}

    candidates = [
        str(student.get("counselorId") or ""),
        str(profile.get("counselorId") or ""),
        str((student.get("counselorDetails") or {}).get("id") or ""),
        str((profile.get("counselorDetails") or {}).get("id") or ""),
    ]
    emails = [
        (student.get("counselorEmail") or "").strip().lower(),
        (profile.get("counselorEmail") or "").strip().lower(),
        str((student.get("counselorDetails") or {}).get("email") or "").strip().lower(),
        str((profile.get("counselorDetails") or {}).get("email") or "").strip().lower(),
    ]
    if counselor_id and counselor_id in candidates:
        return True
    if counselor_email and counselor_email in emails:
        return True
    assigned = counselor.get("assignedStudents") or []
    student_email = (student.get("email") or "").strip().lower()
    if student_email and any(str(e).strip().lower() == student_email for e in assigned):
        return True
    return False


def _counselor_decision_history(event: str, current_user: dict) -> List[dict]:
    counselor_email = str(current_user.get("email") or "").strip()
    if not counselor_email:
        return []

    events = audit_logs.find({
        "event": event,
        "by": {"$regex": f"^{re.escape(counselor_email)}$", "$options": "i"},
    })
    return sorted(events, key=lambda item: str(item.get("at") or ""), reverse=True)


def _history_student(email: str):
    student = users.find_one({"email": email, "role": "student"}) or {"email": email}
    profile = profiles.find_one({"email": email}) or student.get("profile") or {}
    return student, profile


def _assert_counselor_owns_student(current_user: dict, student: dict):
    counselor = _resolve_current_counselor(current_user)
    if not counselor:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Counselor record not found")
    profile = profiles.find_one({"email": student.get("email")}) or {}
    if not _counselor_owns_student(counselor, student, profile):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only act on students assigned to you",
        )


@router.get("/personal_data", response_model=List[PersonalDataApprovalItem])
async def list_personal_data_approvals(
    approval_status: str = Query("pending", alias="status"),
    current_user: dict = Depends(require_counselor),
):
    """List pending personal-data reviews or this counselor's past decisions."""
    approval_status = approval_status.strip().lower()
    if approval_status not in {"pending", "approved", "rejected"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid approval status")

    if approval_status in {"approved", "rejected"}:
        event = f"student_personal_data_{approval_status}"
        results = []
        for item in _counselor_decision_history(event, current_user):
            email = str(item.get("studentEmail") or "").strip().lower()
            if not email:
                continue
            student, profile = _history_student(email)
            results.append(PersonalDataApprovalItem(
                id=str(item.get("_id") or f"{email}:{item.get('at')}"),
                email=email,
                name=student.get("name"),
                profile=_sanitize_profile_doc(profile),
                onboardingStatus=student.get("onboardingStatus"),
                status=approval_status,
                decisionAt=item.get("at"),
                decisionBy=item.get("by"),
                rejectionReason=item.get("reason"),
            ))
        return results

    counselor = _resolve_current_counselor(current_user)

    base_query = {"role": "student", "onboardingStatus": STUDENT_ONBOARDING_STATUS["PENDING_PROFILE_VERIFICATION"]}

    cursor = users.find(base_query)
    results = []

    for s in cursor:
        email = s.get("email")
        profile = profiles.find_one({"email": email}) or s.get("profile") or {}
        profile = _sanitize_profile_doc(profile)

        # If no counselor context is provided, include all pending items
        include = True
        if counselor:
            include = False
            counselor_id = str(counselor.get("_id"))
            counselor_email = counselor.get("email")

            # Check mappings on the user doc
            if str(s.get("counselorId") or "") == counselor_id or (s.get("counselorEmail") or "") == counselor_email:
                include = True

            # Check mappings on the profile doc
            if not include:
                prof_counselor_id = str((profile or {}).get("counselorId") or "")
                prof_counselor_email = (profile or {}).get("counselorEmail") or ""
                if prof_counselor_id == counselor_id or prof_counselor_email == counselor_email:
                    include = True

            # Also check nested counselorDetails where present
            if not include:
                details = (s.get("counselorDetails") or {})
                pd = (profile or {}).get("counselorDetails") or {}
                if str(details.get("id") or "") == counselor_id or details.get("email") == counselor_email:
                    include = True
                if str(pd.get("id") or "") == counselor_id or pd.get("email") == counselor_email:
                    include = True

        if not include:
            continue

        results.append(
            PersonalDataApprovalItem(
                email=email,
                name=s.get("name"),
                profile=profile,
                onboardingStatus=s.get("onboardingStatus"),
                status="pending",
            )
        )

    return results


@router.post("/personal_data", response_model=dict)
async def handle_personal_data_approval(payload: ApprovalActionRequest, current_user: dict = Depends(require_counselor)):
    """Approve or reject a student's personal data verification. Rejection requires a reason when configured."""
    action = (payload.action or "").strip().lower()
    student_email = (payload.studentEmail or "").strip().lower()

    if action not in ("approve", "reject"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid action")

    student = users.find_one({"email": student_email, "role": "student"})
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    _assert_counselor_owns_student(current_user, student)

    now = datetime.utcnow()

    if action == "approve":
        updates = {
            "onboardingStatus": STUDENT_ONBOARDING_STATUS["VERIFIED"],
            "isOnboardingComplete": True,
            "isActive": True,
            "personalDataApprovedBy": current_user.get("email"),
            "personalDataApprovedAt": now,
            "updatedAt": now,
        }
        users.update_one({"_id": student.get("_id")}, {"$set": updates})
        audit_logs.insert_one({
            "event": "student_personal_data_approved",
            "studentEmail": student_email,
            "by": current_user.get("email"),
            "at": now,
        })
        try:
            notifications.insert_one({
                "email": student_email,
                "title": "Profile Verified",
                "message": f"Your profile has been verified by {current_user.get('email')}",
                "type": "success",
                "isRead": False,
                "meta": {"action": "profile_verified"},
                "createdAt": now,
            })
        except Exception:
            pass
        return {"success": True, "message": "Student personal data approved"}

    # action == reject
    if MANDATORY_REJECTION_REASON and not payload.rejectionReason:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Rejection reason required")

    rejection_record = {
        "rejectionReason": payload.rejectionReason,
        "rejectedBy": current_user.get("email"),
        "rejectedAt": now,
    }

    updates = {
        # Return student to profile completion so they can fix gaps and resubmit
        "onboardingStatus": STUDENT_ONBOARDING_STATUS["LOGIN_APPROVED"],
        "isOnboardingComplete": False,
        "isActive": False,
        "lastPersonalDataRejection": rejection_record,
        "updatedAt": now,
    }

    users.update_one({"_id": student.get("_id")}, {"$set": updates})
    audit_logs.insert_one({
        "event": "student_personal_data_rejected",
        "studentEmail": student_email,
        "by": current_user.get("email"),
        "reason": payload.rejectionReason,
        "at": now,
    })
    try:
        notifications.insert_one({
            "email": student_email,
            "title": "Profile Rejected",
            "message": f"Your profile verification was rejected: {payload.rejectionReason}",
            "type": "error",
            "isRead": False,
            "meta": {"action": "profile_rejected"},
            "createdAt": now,
        })
    except Exception:
        pass

    return {"success": True, "message": "Student personal data rejected", "reason": payload.rejectionReason}


@router.get("/login", response_model=List[StudentApprovalItem])
async def list_login_approvals(
    approval_status: str = Query("pending", alias="status"),
    current_user: dict = Depends(require_counselor),
):
    """List students awaiting counselor login approval."""
    approval_status = approval_status.strip().lower()
    if approval_status not in {"pending", "approved", "rejected"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid approval status")

    if approval_status in {"approved", "rejected"}:
        event = f"student_login_{approval_status}"
        results = []
        for item in _counselor_decision_history(event, current_user):
            email = str(item.get("studentEmail") or "").strip().lower()
            if not email:
                continue
            student, profile = _history_student(email)
            snapshot = _login_identity_snapshot(student, profile)
            results.append(StudentApprovalItem(
                **snapshot,
                id=str(item.get("_id") or f"{email}:{item.get('at')}"),
                status=approval_status,
                decisionAt=item.get("at"),
                decisionBy=item.get("by"),
                rejectionReason=item.get("reason"),
            ))
        return results

    counselor = _resolve_current_counselor(current_user)
    query = {"role": "student", "onboardingStatus": STUDENT_ONBOARDING_STATUS["PENDING_LOGIN_APPROVAL"]}
    if counselor:
        query.update(_counselor_filter(counselor))

    cursor = users.find(query)
    results = []
    for s in cursor:
        email = s.get("email")
        profile = profiles.find_one({"email": email}) or {}
        snap = _login_identity_snapshot(s, profile)
        results.append(StudentApprovalItem(**snap, status="pending"))

    return results


@router.post("/login", response_model=dict)
async def handle_login_approval(payload: ApprovalActionRequest, current_user: dict = Depends(require_counselor)):
    """Approve or reject a student's login. Rejection requires a reason when configured."""
    action = (payload.action or "").strip().lower()
    student_email = (payload.studentEmail or "").strip().lower()

    if action not in ("approve", "reject"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid action")

    student = users.find_one({"email": student_email, "role": "student"})
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    _assert_counselor_owns_student(current_user, student)

    now = datetime.utcnow()

    if action == "approve":
        updates = {
            "onboardingStatus": STUDENT_ONBOARDING_STATUS["LOGIN_APPROVED"],
            "isOnboardingComplete": False,
            "isActive": False,
            "loginApprovedBy": current_user.get("email"),
            "loginApprovedAt": now,
            "updatedAt": now,
        }
        users.update_one({"_id": student.get("_id")}, {"$set": updates})
        audit_logs.insert_one({
            "event": "student_login_approved",
            "studentEmail": student_email,
            "by": current_user.get("email"),
            "at": now,
        })
        try:
            notifications.insert_one({
                "email": student_email,
                "title": "Login Approved",
                "message": f"Your account login has been approved by {current_user.get('email')}",
                "type": "success",
                "isRead": False,
                "meta": {"action": "login_approved"},
                "createdAt": now,
            })
        except Exception:
            pass
        return {"success": True, "message": "Student login approved"}

    # action == reject
    if MANDATORY_REJECTION_REASON and not payload.rejectionReason:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Rejection reason required")

    rejection_record = {
        "rejectionReason": payload.rejectionReason,
        "rejectedBy": current_user.get("email"),
        "rejectedAt": now,
    }

    updates = {
        # Stay in student lifecycle (do NOT use counselor "draft")
        "onboardingStatus": STUDENT_ONBOARDING_STATUS["PENDING_LOGIN_APPROVAL"],
        "isOnboardingComplete": False,
        "isActive": False,
        "lastLoginRejection": rejection_record,
        "updatedAt": now,
    }

    # Unlock counselor remapping after login reject (O-09 recovery)
    student_email = student.get("email")
    previous_counselor_id = str(student.get("counselorId") or "").strip()
    if previous_counselor_id:
        try:
            users.update_one(
                {"_id": ObjectId(previous_counselor_id), "role": "counselor"},
                {"$pull": {"assignedStudents": student_email}},
            )
        except Exception:
            pass

    users.update_one(
        {"_id": student.get("_id")},
        {
            "$set": updates,
            "$unset": {"counselorId": "", "counselorEmail": ""},
        },
    )
    profiles.update_one(
        {"email": student_email},
        {"$unset": {"counselorId": "", "counselorEmail": ""}},
    )
    audit_logs.insert_one({
        "event": "student_login_rejected",
        "studentEmail": student_email,
        "by": current_user.get("email"),
        "reason": payload.rejectionReason,
        "at": now,
    })
    try:
        notifications.insert_one({
            "email": student_email,
            "title": "Login Rejected",
            "message": f"Your account login was rejected: {payload.rejectionReason}",
            "type": "error",
            "isRead": False,
            "meta": {"action": "login_rejected"},
            "createdAt": now,
        })
    except Exception:
        pass

    return {"success": True, "message": "Student login rejected", "reason": payload.rejectionReason}
