"""
Student Meeting Routes
Read-only access to approved meetings with eligibility filtering and read tracking.
"""

from fastapi import APIRouter, Depends, HTTPException
from shared.middleware.auth import require_student
from shared.core.database import meetings, meeting_reads, users
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/meetings", tags=["Student Meetings"])


# ============================================
# HELPER FUNCTIONS
# ============================================

def meeting_helper(meeting, is_read=False) -> dict:
    """Convert MongoDB meeting document to JSON-serializable dict for students"""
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
        "createdByName": meeting.get("createdByName", ""),
        "createdAt": str(meeting["createdAt"]) if meeting.get("createdAt") else None,
        "approvedAt": str(meeting["approvedAt"]) if meeting.get("approvedAt") else None,
        "isRead": is_read,
    }


# ============================================
# ROUTES
# ============================================

@router.get("")
def get_approved_meetings(current_user: dict = Depends(require_student)):
    """
    Fetch approved, non-deleted meetings visible to the current student.

    FIX 8: Query ALWAYS uses status='approved' AND isDeleted=False.
    FIX 1: Applies eligibility filtering based on student's branch, year, CGPA, backlogs.
    FIX 5: Attaches isRead flag for each meeting.
    """
    student_email = current_user["email"]

    # FIX 8: ONLY approved + non-deleted — NEVER return pending/rejected
    base_query = {"status": "approved", "isDeleted": False}
    meetings_list = list(meetings.find(base_query).sort("date", -1))

    if not meetings_list:
        return {
            "success": True,
            "data": {
                "meetings": [],
                "total": 0
            }
        }

    # Get student profile for eligibility checking
    student = users.find_one({
        "email": student_email,
        "role": "student"
    })

    student_branch = ""
    student_year = ""
    student_cgpa = 0.0
    student_backlogs = 0

    if student:
        student_branch = student.get("branch", student.get("department", ""))
        student_year = str(student.get("year", student.get("currentYear", "")))
        try:
            student_cgpa = float(student.get("cgpa", student.get("currentCGPA", 0)))
        except (ValueError, TypeError):
            student_cgpa = 0.0
        try:
            student_backlogs = int(student.get("activeBacklogs", student.get("backlogs", 0)))
        except (ValueError, TypeError):
            student_backlogs = 0

    # FIX 1: Apply eligibility filtering
    eligible_meetings = []
    for meeting in meetings_list:
        scope = meeting.get("visibilityScope", "all")

        # If scope is 'all', every student can see it
        if scope == "all":
            eligible_meetings.append(meeting)
            continue

        # Eligible-only: check all criteria
        branches = meeting.get("eligibleBranches", [])
        years = meeting.get("eligibleYears", [])
        min_cgpa = meeting.get("minimumCgpa", 0.0)
        max_backlogs = meeting.get("allowedBacklogs", -1)

        # Empty list = no restriction (all branches/years allowed)
        branch_ok = not branches or student_branch in branches
        year_ok = not years or student_year in years
        cgpa_ok = min_cgpa <= 0 or student_cgpa >= min_cgpa
        backlogs_ok = max_backlogs < 0 or student_backlogs <= max_backlogs

        if branch_ok and year_ok and cgpa_ok and backlogs_ok:
            eligible_meetings.append(meeting)

    # FIX 5: Check read status for each meeting
    meeting_ids = [str(m["_id"]) for m in eligible_meetings]
    read_records = list(meeting_reads.find({
        "meetingId": {"$in": meeting_ids},
        "studentEmail": student_email
    }))
    read_ids = {r["meetingId"] for r in read_records}

    result = [
        meeting_helper(m, is_read=(str(m["_id"]) in read_ids))
        for m in eligible_meetings
    ]

    return {
        "success": True,
        "data": {
            "meetings": result,
            "total": len(result)
        }
    }


@router.post("/{meeting_id}/mark-read")
def mark_meeting_read(meeting_id: str, current_user: dict = Depends(require_student)):
    """
    Mark a meeting as read by the current student.
    Uses upsert to prevent duplicate entries.
    """
    try:
        ObjectId(meeting_id)  # Validate format
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid meeting ID format")

    # Verify meeting exists and is approved
    meeting = meetings.find_one({
        "_id": ObjectId(meeting_id),
        "status": "approved",
        "isDeleted": False
    })

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Upsert read record
    meeting_reads.update_one(
        {
            "meetingId": meeting_id,
            "studentEmail": current_user["email"]
        },
        {
            "$set": {
                "meetingId": meeting_id,
                "studentEmail": current_user["email"],
                "readAt": datetime.utcnow()
            }
        },
        upsert=True
    )

    return {"success": True, "message": "Meeting marked as read"}


@router.get("/unread-count")
def get_unread_meeting_count(current_user: dict = Depends(require_student)):
    """
    Get count of approved meetings that the student hasn't read yet.
    Only counts meetings the student is eligible for.
    """
    student_email = current_user["email"]

    # Get total approved, non-deleted meetings
    approved_meetings = list(meetings.find({
        "status": "approved",
        "isDeleted": False
    }))

    if not approved_meetings:
        return {"success": True, "count": 0}

    # Get student profile for eligibility
    student = users.find_one({"email": student_email, "role": "student"})
    student_branch = ""
    student_year = ""
    student_cgpa = 0.0
    student_backlogs = 0

    if student:
        student_branch = student.get("branch", student.get("department", ""))
        student_year = str(student.get("year", student.get("currentYear", "")))
        try:
            student_cgpa = float(student.get("cgpa", student.get("currentCGPA", 0)))
        except (ValueError, TypeError):
            student_cgpa = 0.0
        try:
            student_backlogs = int(student.get("activeBacklogs", student.get("backlogs", 0)))
        except (ValueError, TypeError):
            student_backlogs = 0

    # Filter by eligibility
    eligible_ids = []
    for m in approved_meetings:
        scope = m.get("visibilityScope", "all")
        if scope == "all":
            eligible_ids.append(str(m["_id"]))
            continue
        branches = m.get("eligibleBranches", [])
        years = m.get("eligibleYears", [])
        min_cgpa = m.get("minimumCgpa", 0.0)
        max_backlogs = m.get("allowedBacklogs", -1)
        branch_ok = not branches or student_branch in branches
        year_ok = not years or student_year in years
        cgpa_ok = min_cgpa <= 0 or student_cgpa >= min_cgpa
        backlogs_ok = max_backlogs < 0 or student_backlogs <= max_backlogs
        if branch_ok and year_ok and cgpa_ok and backlogs_ok:
            eligible_ids.append(str(m["_id"]))

    if not eligible_ids:
        return {"success": True, "count": 0}

    # Count how many the student has read
    read_count = meeting_reads.count_documents({
        "meetingId": {"$in": eligible_ids},
        "studentEmail": student_email
    })

    unread = len(eligible_ids) - read_count
    return {"success": True, "count": max(0, unread)}
