"""
CDC Director Meeting Approval Routes
Handles meeting approval/rejection workflow with audit trail.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional
from shared.middleware.auth import require_cdc_director
from shared.core.database import meetings
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/api/director/meetings", tags=["Meeting Approvals"])


# ============================================
# PYDANTIC MODELS
# ============================================

class RejectRequest(BaseModel):
    """Schema for rejecting a meeting"""
    reason: str = Field(..., min_length=1, max_length=1000)


# ============================================
# HELPER FUNCTIONS
# ============================================

def meeting_helper(meeting) -> dict:
    """Convert MongoDB meeting document to JSON-serializable dict"""
    if not meeting:
        return None

    # Serialize approval history
    history = []
    for entry in meeting.get("approvalHistory", []):
        history.append({
            "action": entry.get("action", ""),
            "by": entry.get("by", ""),
            "byName": entry.get("byName", ""),
            "at": str(entry["at"]) if entry.get("at") else None,
            "reason": entry.get("reason"),
        })

    return {
        "id": str(meeting["_id"]),
        "title": meeting.get("title", ""),
        "date": meeting.get("date", ""),
        "time": meeting.get("time", ""),
        "platform": meeting.get("platform", ""),
        "meetingLink": meeting.get("meetingLink", ""),
        "meetingId": meeting.get("meetingId", ""),
        "passcode": meeting.get("passcode", ""),
        "instructions": meeting.get("instructions", ""),
        "importantNote": meeting.get("importantNote", ""),
        "contact": meeting.get("contact", ""),
        "eligibleBranches": meeting.get("eligibleBranches", []),
        "eligibleYears": meeting.get("eligibleYears", []),
        "minimumCgpa": meeting.get("minimumCgpa", 0.0),
        "allowedBacklogs": meeting.get("allowedBacklogs", -1),
        "visibilityScope": meeting.get("visibilityScope", "all"),
        "status": meeting.get("status", "pending"),
        "createdBy": meeting.get("createdBy", ""),
        "createdByName": meeting.get("createdByName", ""),
        "createdByRole": meeting.get("createdByRole", ""),
        "approvedBy": meeting.get("approvedBy"),
        "approvedAt": str(meeting["approvedAt"]) if meeting.get("approvedAt") else None,
        "rejectionReason": meeting.get("rejectionReason"),
        "approvalHistory": history,
        "createdAt": str(meeting["createdAt"]) if meeting.get("createdAt") else None,
        "updatedAt": str(meeting["updatedAt"]) if meeting.get("updatedAt") else None,
    }


# ============================================
# ROUTES
# ============================================

@router.get("/pending")
def get_pending_meetings(current_user: dict = Depends(require_cdc_director)):
    """
    Fetch all meetings with status 'pending' that are not soft-deleted.
    """
    query = {"status": "pending", "isDeleted": False}
    meetings_list = list(meetings.find(query).sort("createdAt", -1))

    return {
        "success": True,
        "data": {
            "meetings": [meeting_helper(m) for m in meetings_list],
            "total": len(meetings_list)
        }
    }


@router.get("/all")
def get_all_meetings(current_user: dict = Depends(require_cdc_director)):
    """
    Fetch all meetings (all statuses) that are not soft-deleted.
    For director overview across all states.
    """
    query = {"isDeleted": False}
    meetings_list = list(meetings.find(query).sort("createdAt", -1))

    return {
        "success": True,
        "data": {
            "meetings": [meeting_helper(m) for m in meetings_list],
            "total": len(meetings_list)
        }
    }


@router.get("/pending-count")
def get_pending_meeting_count(current_user: dict = Depends(require_cdc_director)):
    """
    Get count of pending meetings (for sidebar badge).
    Only counts meetings with status 'pending' and not deleted.
    """
    count = meetings.count_documents({"status": "pending", "isDeleted": False})
    return {"success": True, "count": count}


@router.post("/{meeting_id}/approve")
def approve_meeting(meeting_id: str, current_user: dict = Depends(require_cdc_director)):
    """
    Approve a pending meeting.
    - MUST be in 'pending' status (prevents duplicate approvals)
    - Sets status to 'approved'
    - Records approval in approvalHistory audit trail
    """
    try:
        obj_id = ObjectId(meeting_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid meeting ID format")

    meeting = meetings.find_one({"_id": obj_id, "isDeleted": False})

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # FIX 7: Prevent duplicate approval — only pending meetings can be approved
    if meeting.get("status") != "pending":
        raise HTTPException(
            status_code=400,
            detail=f"Meeting is not in pending status. Current status: {meeting.get('status')}"
        )

    now = datetime.utcnow()
    director_email = current_user["email"]
    director_name = current_user.get("name", director_email)

    # Update meeting status + append to audit trail
    meetings.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "status": "approved",
                "approvedBy": director_email,
                "approvedAt": now,
                "updatedAt": now
            },
            "$push": {
                "approvalHistory": {
                    "action": "approved",
                    "by": director_email,
                    "byName": director_name,
                    "at": now,
                    "reason": None
                }
            }
        }
    )

    updated = meetings.find_one({"_id": obj_id})
    return {"success": True, "data": meeting_helper(updated), "message": "Meeting approved successfully"}


@router.post("/{meeting_id}/reject")
def reject_meeting(meeting_id: str, body: RejectRequest, current_user: dict = Depends(require_cdc_director)):
    """
    Reject a pending meeting with a reason.
    - MUST be in 'pending' status (prevents duplicate rejections)
    - Sets status to 'rejected'
    - Records rejection reason and audit trail entry
    """
    try:
        obj_id = ObjectId(meeting_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid meeting ID format")

    meeting = meetings.find_one({"_id": obj_id, "isDeleted": False})

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # FIX 7: Prevent duplicate rejection — only pending meetings can be rejected
    if meeting.get("status") != "pending":
        raise HTTPException(
            status_code=400,
            detail=f"Meeting is not in pending status. Current status: {meeting.get('status')}"
        )

    now = datetime.utcnow()
    director_email = current_user["email"]
    director_name = current_user.get("name", director_email)

    # Update meeting status + append to audit trail
    meetings.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "status": "rejected",
                "rejectionReason": body.reason,
                "updatedAt": now
            },
            "$push": {
                "approvalHistory": {
                    "action": "rejected",
                    "by": director_email,
                    "byName": director_name,
                    "at": now,
                    "reason": body.reason
                }
            }
        }
    )

    updated = meetings.find_one({"_id": obj_id})
    return {"success": True, "data": meeting_helper(updated), "message": "Meeting rejected"}
