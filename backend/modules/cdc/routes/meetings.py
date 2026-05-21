"""
CDC Meeting CRUD Routes
Handles meeting creation, retrieval, update, and soft-delete for CDC Members.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional, List
from shared.middleware.auth import require_cdc_member
from shared.core.database import meetings
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/api/cdc/meetings", tags=["CDC Meetings"])


# ============================================
# PYDANTIC MODELS
# ============================================

class MeetingCreate(BaseModel):
    """Schema for creating a new meeting"""
    title: str = Field(..., min_length=1, max_length=200)
    date: str = Field(..., min_length=1)
    time: str = Field(..., min_length=1)
    platform: str = Field(..., min_length=1)
    meetingLink: str = Field(..., min_length=1)
    meetingId: Optional[str] = ""
    passcode: Optional[str] = ""
    instructions: Optional[str] = ""
    importantNote: Optional[str] = ""
    contact: Optional[str] = ""
    eligibleBranches: Optional[List[str]] = []
    eligibleYears: Optional[List[str]] = []
    minimumCgpa: Optional[float] = 0.0
    allowedBacklogs: Optional[int] = -1
    visibilityScope: Optional[str] = "all"


class MeetingUpdate(BaseModel):
    """Schema for updating an existing meeting"""
    title: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None
    platform: Optional[str] = None
    meetingLink: Optional[str] = None
    meetingId: Optional[str] = None
    passcode: Optional[str] = None
    instructions: Optional[str] = None
    importantNote: Optional[str] = None
    contact: Optional[str] = None
    eligibleBranches: Optional[List[str]] = None
    eligibleYears: Optional[List[str]] = None
    minimumCgpa: Optional[float] = None
    allowedBacklogs: Optional[int] = None
    visibilityScope: Optional[str] = None


# ============================================
# HELPER FUNCTIONS
# ============================================

def meeting_helper(meeting) -> dict:
    """Convert MongoDB meeting document to JSON-serializable dict"""
    if not meeting:
        return None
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
        "isDeleted": meeting.get("isDeleted", False),
        "deletedAt": str(meeting["deletedAt"]) if meeting.get("deletedAt") else None,
        "deletedBy": meeting.get("deletedBy"),
        "createdBy": meeting.get("createdBy", ""),
        "createdByName": meeting.get("createdByName", ""),
        "createdByRole": meeting.get("createdByRole", ""),
        "approvedBy": meeting.get("approvedBy"),
        "approvedAt": str(meeting["approvedAt"]) if meeting.get("approvedAt") else None,
        "rejectionReason": meeting.get("rejectionReason"),
        "approvalHistory": meeting.get("approvalHistory", []),
        "createdAt": str(meeting["createdAt"]) if meeting.get("createdAt") else None,
        "updatedAt": str(meeting["updatedAt"]) if meeting.get("updatedAt") else None,
    }


# ============================================
# ROUTES
# ============================================

@router.post("", status_code=status.HTTP_201_CREATED)
def create_meeting(data: MeetingCreate, current_user: dict = Depends(require_cdc_member)):
    """
    Create a new meeting.
    Sets status to 'pending' and isDeleted to False.
    """
    now = datetime.utcnow()

    meeting_doc = {
        "title": data.title,
        "date": data.date,
        "time": data.time,
        "platform": data.platform,
        "meetingLink": data.meetingLink,
        "meetingId": data.meetingId or "",
        "passcode": data.passcode or "",
        "instructions": data.instructions or "",
        "importantNote": data.importantNote or "",
        "contact": data.contact or "",
        "eligibleBranches": data.eligibleBranches or [],
        "eligibleYears": data.eligibleYears or [],
        "minimumCgpa": data.minimumCgpa if data.minimumCgpa is not None else 0.0,
        "allowedBacklogs": data.allowedBacklogs if data.allowedBacklogs is not None else -1,
        "visibilityScope": data.visibilityScope or "all",
        "status": "pending",
        "isDeleted": False,
        "deletedAt": None,
        "deletedBy": None,
        "createdBy": current_user["email"],
        "createdByName": current_user.get("name", current_user["email"]),
        "createdByRole": current_user.get("role", "cdc_member"),
        "approvedBy": None,
        "approvedAt": None,
        "rejectionReason": None,
        "approvalHistory": [],
        "createdAt": now,
        "updatedAt": now,
    }

    result = meetings.insert_one(meeting_doc)
    created = meetings.find_one({"_id": result.inserted_id})

    return {"success": True, "data": meeting_helper(created)}


@router.get("/my")
def get_my_meetings(current_user: dict = Depends(require_cdc_member)):
    """
    Fetch all meetings created by the current user.
    Excludes soft-deleted meetings. Sorted by createdAt descending.
    """
    query = {
        "createdBy": current_user["email"],
        "isDeleted": False
    }

    meetings_list = list(
        meetings.find(query).sort("createdAt", -1)
    )

    return {
        "success": True,
        "data": {
            "meetings": [meeting_helper(m) for m in meetings_list],
            "total": len(meetings_list)
        }
    }


@router.get("/{meeting_id}")
def get_meeting_by_id(meeting_id: str, current_user: dict = Depends(require_cdc_member)):
    """
    Get a single meeting by ID.
    """
    try:
        obj_id = ObjectId(meeting_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid meeting ID format")

    meeting = meetings.find_one({"_id": obj_id, "isDeleted": False})

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    return {"success": True, "data": meeting_helper(meeting)}


@router.put("/{meeting_id}")
def update_meeting(meeting_id: str, data: MeetingUpdate, current_user: dict = Depends(require_cdc_member)):
    """
    Update an existing meeting.
    Only the creator can update their own meetings.
    """
    try:
        obj_id = ObjectId(meeting_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid meeting ID format")

    # Find the meeting
    meeting = meetings.find_one({"_id": obj_id, "isDeleted": False})

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Verify ownership
    if meeting.get("createdBy") != current_user["email"]:
        raise HTTPException(status_code=403, detail="You can only edit your own meetings")

    # Build update dict (only non-None fields)
    update_dict = {k: v for k, v in data.model_dump().items() if v is not None}

    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")

    update_dict["updatedAt"] = datetime.utcnow()

    meetings.update_one({"_id": obj_id}, {"$set": update_dict})

    updated = meetings.find_one({"_id": obj_id})
    return {"success": True, "data": meeting_helper(updated)}


@router.delete("/{meeting_id}")
def delete_meeting(meeting_id: str, current_user: dict = Depends(require_cdc_member)):
    """
    Soft-delete a meeting.
    Sets isDeleted=True instead of permanently removing.
    Preserves audit history and analytics data.
    """
    try:
        obj_id = ObjectId(meeting_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid meeting ID format")

    meeting = meetings.find_one({"_id": obj_id, "isDeleted": False})

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Verify ownership
    if meeting.get("createdBy") != current_user["email"]:
        raise HTTPException(status_code=403, detail="You can only delete your own meetings")

    # Soft delete - NEVER use delete_one()
    now = datetime.utcnow()
    meetings.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "isDeleted": True,
                "deletedAt": now,
                "deletedBy": current_user["email"],
                "updatedAt": now
            }
        }
    )

    return {"success": True, "message": "Meeting archived successfully"}
