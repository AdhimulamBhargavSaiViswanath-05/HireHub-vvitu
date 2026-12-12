from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId
from datetime import datetime

from auth.auth_middleware import student_auth
from shared.middleware.auth import require_cdc_member, require_onboarding_complete
from shared.core.database import applications, drives, db, profiles
from shared.utils.application_status import (
    normalize_application_status,
    apply_applicant_pipeline_update,
    normalize_selection_process,
)
from shared.utils.drive_fields import normalize_eligibility_criteria
from .notification_routes import create_notification

router = APIRouter(prefix="/applications", tags=["Applications"])

# Placement contacts collection
placement_contacts = db.placement_contacts


# -----------------------------------------
# INTERNAL HELPERS
# -----------------------------------------
def normalize_status(status: str) -> str:
    return normalize_application_status(status)


def serialize_application(app, drive=None):
    result = {
        "id": str(app["_id"]),
        "driveId": app["driveId"],

        "company": drive.get("company") if drive else "Unknown Company",
        "position": drive.get("role") if drive else "Unknown Role",
        "package": drive.get("ctc") if drive else 0,
        "location": drive.get("location") if drive else None,
        "drivePostedAt": (drive.get("postedDate") or drive.get("createdAt")) if drive else None,
        "driveUpdatedAt": drive.get("updatedAt") if drive else None,
        "driveDeadline": (drive.get("deadline") or drive.get("driveDate")) if drive else None,
        "eligibilityCriteria": normalize_eligibility_criteria(drive.get("eligibilityCriteria")) if drive else {},
        "selectionProcess": drive.get("selectionProcess", []) if drive else [],

        # ✅ standardized lowercase status
        "status": normalize_status(app.get("status", "applied")),

        # ✅ appliedAt instead of appliedDate (with fallback for legacy data)
        "appliedAt": app.get("appliedAt") or app.get("appliedDate"),

        "nextStep": app.get("nextStep"),
        "currentRound": app.get("currentRound") or app.get("nextStep"),
        "roundProgress": app.get("roundProgress") or [],
        "remarks": app.get("remarks") or app.get("feedback"),
        "statusUpdatedAt": app.get("statusUpdatedAt") or app.get("updatedAt"),
        "feedback": app.get("feedback"),  # NEW - feedback from admin
        "isSample": False,
        "applyMode": app.get("applyMode") or ("external" if (drive or {}).get("applyType") == "EXTERNAL" else "internal"),
        "externalTrackStatus": app.get("externalTrackStatus"),
        "externalApplyUrl": (drive or {}).get("externalApplyUrl") or "",
        "externalInstructions": (drive or {}).get("externalInstructions") or "",
        "requiresProof": bool((drive or {}).get("requiresProof") or False),
        "applicationRefId": app.get("applicationRefId"),
    }
    
    # Add contact person who announced this drive (if drive exists and has announcedBy)
    if drive:
        announced_by_email = drive.get("announcedBy")
        if announced_by_email:
            # Try exact email match first
            contact_person = placement_contacts.find_one({"email": announced_by_email, "isAvailable": True})
            # If not found, try case-insensitive match
            if not contact_person:
                contact_person = placement_contacts.find_one({
                    "email": {"$regex": f"^{announced_by_email}$", "$options": "i"},
                    "isAvailable": True
                })
            if contact_person:
                result["contactPerson"] = {
                    "id": str(contact_person["_id"]),
                    "name": contact_person.get("name"),
                    "role": contact_person.get("role"),
                    "department": contact_person.get("department"),
                    "email": contact_person.get("email"),
                    "phone": contact_person.get("phone"),
                    "officeHours": contact_person.get("officeHours"),
                    "responsibilities": contact_person.get("responsibilities", [])
                }
    
    return result


# -----------------------------------------
# GET MY APPLICATIONS
# Frontend: GET /applications/me
# -----------------------------------------
@router.get("/me")
def get_my_applications(payload=Depends(student_auth)):
    email = payload["email"]
    results = []
    seen_drives = set()

    # Iterate user's applications and remove any orphaned entries whose drive was deleted.
    for app in list(applications.find({"email": email})):  # list() to allow safe deletion during iteration
        try:
            drive = drives.find_one({"_id": ObjectId(app["driveId"])})
        except Exception:
            drive = None

        if not drive:
            # Drive no longer exists - remove the application to keep user's view consistent
            try:
                applications.delete_one({"_id": app["_id"]})
                print(f"[CLEANUP] Removed orphaned application {app.get('_id')} for user {email}")
            except Exception as e:
                print(f"[WARNING] Failed to remove orphaned application {app.get('_id')}: {e}")
            continue

        seen_drives.add(str(drive["_id"]))
        serialized = serialize_application(app, drive)
        # Enrich with live external track when present
        try:
            from shared.core.database import external_application_tracks
            track = external_application_tracks.find_one({"driveId": str(drive["_id"]), "email": email})
            if track:
                serialized["externalTrackStatus"] = track.get("currentStatus") or serialized.get("externalTrackStatus")
                serialized["applicationRefId"] = track.get("applicationRefId") or serialized.get("applicationRefId")
                serialized["applyMode"] = "external"
        except Exception:
            pass
        results.append(serialized)

    # Include external tracks that are click-only (no application yet)
    try:
        from shared.core.database import external_application_tracks
        for track in external_application_tracks.find({"email": email}):
            drive_id = track.get("driveId")
            if not drive_id or drive_id in seen_drives:
                continue
            if track.get("currentStatus") not in ("LINK_CLICKED_PENDING", "DISMISSED", "UNKNOWN_UNCONFIRMED"):
                continue
            try:
                drive = drives.find_one({"_id": ObjectId(drive_id)})
            except Exception:
                drive = None
            if not drive:
                continue
            results.append({
                "id": f"track-{track.get('_id')}",
                "driveId": drive_id,
                "company": drive.get("company", "Unknown Company"),
                "position": drive.get("role", "Unknown Role"),
                "package": drive.get("ctc", 0),
                "location": drive.get("location"),
                "drivePostedAt": drive.get("postedDate") or drive.get("createdAt"),
                "driveUpdatedAt": drive.get("updatedAt"),
                "driveDeadline": drive.get("deadline") or drive.get("driveDate"),
                "eligibilityCriteria": drive.get("eligibilityCriteria") or {},
                "selectionProcess": drive.get("selectionProcess") or [],
                "status": "applied" if track.get("currentStatus") != "DISMISSED" else "withdrawn",
                "appliedAt": track.get("redirectClickedAt") or track.get("createdAt"),
                "nextStep": "Confirm external application" if track.get("currentStatus") == "LINK_CLICKED_PENDING" else None,
                "feedback": None,
                "isSample": False,
                "applyMode": "external",
                "externalTrackStatus": track.get("currentStatus"),
                "externalApplyUrl": drive.get("externalApplyUrl") or "",
                "externalInstructions": drive.get("externalInstructions") or "",
                "requiresProof": bool(drive.get("requiresProof") or False),
                "applicationRefId": track.get("applicationRefId"),
                "isExternalTrackOnly": True,
            })
    except Exception as e:
        print(f"[WARNING] Failed to merge external tracks: {e}")

    return results


# -----------------------------------------
# APPLICATION STATS
# Frontend: GET /applications/stats
# -----------------------------------------
@router.get("/stats")
def get_application_stats(payload=Depends(student_auth)):
    email = payload["email"]
    # Clean up orphaned applications first
    for app in list(applications.find({"email": email})):
        try:
            drive = drives.find_one({"_id": ObjectId(app["driveId"])})
        except Exception:
            drive = None

        if not drive:
            try:
                applications.delete_one({"_id": app["_id"]})
                print(f"[CLEANUP] Removed orphaned application {app.get('_id')} for user {email}")
            except Exception as e:
                print(f"[WARNING] Failed to remove orphaned application {app.get('_id')}: {e}")

    apps = list(applications.find({"email": email}))
    normalized_statuses = [normalize_status(a.get("status", "applied")) for a in apps]

    return {
        "total": len(apps),
        "applied": len([s for s in normalized_statuses if s == "applied"]),
        "shortlisted": len([s for s in normalized_statuses if s == "shortlisted"]),
        "interview": len([s for s in normalized_statuses if s == "interview"]),
        "selected": len([s for s in normalized_statuses if s == "selected"]),
        "rejected": len([s for s in normalized_statuses if s == "rejected"])
    }


# -----------------------------------------
# APPLICATION DETAIL
# Frontend: GET /applications/{id}
# -----------------------------------------
@router.get("/{application_id}")
def get_application_detail(application_id: str, payload=Depends(student_auth)):
    # Validate ObjectId format
    if not ObjectId.is_valid(application_id):
        raise HTTPException(status_code=400, detail="Invalid application ID format")
    
    app = applications.find_one({
        "_id": ObjectId(application_id),
        "email": payload["email"]
    })

    if not app:
        # Check if application exists but belongs to different user
        app_exists = applications.find_one({"_id": ObjectId(application_id)})
        if app_exists:
            raise HTTPException(status_code=403, detail="Access denied to this application")
        raise HTTPException(status_code=404, detail="Application not found")

    # If the referenced drive is missing, delete the orphaned application and return 404
    drive = None
    try:
        drive = drives.find_one({"_id": ObjectId(app["driveId"])})
    except Exception:
        drive = None

    if not drive:
        try:
            applications.delete_one({"_id": app["_id"]})
            print(f"[CLEANUP] Removed orphaned application {app.get('_id')} for user {payload.get('email')}")
        except Exception as e:
            print(f"[WARNING] Failed to remove orphaned application {app.get('_id')}: {e}")
        raise HTTPException(status_code=404, detail="Application not found")

    return serialize_application(app, drive)


# -----------------------------------------
# WITHDRAW APPLICATION
# Frontend: POST /applications/{id}/withdraw
# -----------------------------------------
@router.post("/{application_id}/withdraw")
def withdraw_application(
    application_id: str,
    data: dict,
    payload=Depends(require_onboarding_complete)
):
    result = applications.update_one(
        {
            "_id": ObjectId(application_id),
            "email": payload["email"]
        },
        {
            "$set": {
                "status": "withdrawn",
                "withdrawReason": data.get("reason"),
                "withdrawnAt": datetime.utcnow()
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Application not found")

    return {"message": "Application withdrawn successfully"}


# -----------------------------------------
# CDC MEMBER: UPDATE APPLICATION STATUS
# Frontend: POST /applications/{id}/status
# -----------------------------------------
@router.post("/{application_id}/status")
def update_application_status(application_id: str, data: dict, cdc_member=Depends(require_cdc_member)):
    """CDC Member updates application status (roundProgress + notify) — shared pipeline."""
    if not ObjectId.is_valid(application_id):
        raise HTTPException(status_code=400, detail="Invalid application ID")

    app = applications.find_one({"_id": ObjectId(application_id)})
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    drive = None
    drive_id = app.get("driveId")
    if drive_id and ObjectId.is_valid(str(drive_id)):
        drive = drives.find_one({"_id": ObjectId(str(drive_id))})
    if not drive and app.get("driveCode"):
        drive = drives.find_one({"driveCode": app.get("driveCode")})
    if not drive:
        drive = {"company": "Company", "selectionProcess": []}

    updated = apply_applicant_pipeline_update(
        applicant=app,
        drive=drive,
        status=data.get("status"),
        current_round=data.get("currentRound") or data.get("nextStep"),
        remarks=data.get("remarks"),
        updated_by=cdc_member.get("email"),
        notify=True,
    )

    return {
        "message": "Application status updated and notification sent",
        "status": normalize_status((updated or {}).get("status")),
        "applicationId": application_id,
    }


# -----------------------------------------
# CDC MEMBER: ADD FEEDBACK TO APPLICATION
# Frontend: POST /applications/{id}/feedback
# -----------------------------------------
@router.post("/{application_id}/feedback")
def add_feedback(application_id: str, data: dict, cdc_member=Depends(require_cdc_member)):
    """CDC Member adds detailed feedback to a student's application"""
    app = applications.find_one({"_id": ObjectId(application_id)})
    
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    feedback = {
        "categories": data.get("categories", []),  # ["aptitude", "technical", "communication"]
        "scores": data.get("scores", {}),  # {"aptitude": 6, "technical": 4, "communication": 8}
        "comments": data.get("comments", ""),
        "suggestions": data.get("suggestions", []),
        "strengthsIdentified": data.get("strengths", []),
        "areasOfImprovement": data.get("improvements", []),
        "providedBy": cdc_member.get("email"),
        "providedAt": datetime.utcnow()
    }
    
    applications.update_one(
        {"_id": ObjectId(application_id)},
        {"$set": {"feedback": feedback}}
    )
    
    # Notify student about feedback
    drive = drives.find_one({"_id": ObjectId(app["driveId"])})
    company = drive.get("company", "Company") if drive else "Company"
    
    create_notification(
        email=app["email"],
        title=f"Feedback Available - {company}",
        message=f"Performance feedback has been provided for your {company} application. Check it out to improve your skills!",
        notification_type="info",
        category="application",
        related_id=str(app["_id"]),
        action_url=f"/student/applications/{app['_id']}"
    )
    
    return {"message": "Feedback added successfully", "feedback": feedback}


# -----------------------------------------
# UPDATE APPLICATION RESUME
# Frontend: POST /applications/{id}/resume
# -----------------------------------------
@router.post("/{application_id}/resume")
async def update_application_resume(
    application_id: str,
    resume_data: dict,
    payload=Depends(require_onboarding_complete)
):
    """
    Update resume for a specific application
    Allows students to update their resume at allowed stages
    """
    # Validate ObjectId
    if not ObjectId.is_valid(application_id):
        raise HTTPException(status_code=400, detail="Invalid application ID")
    
    # Get application
    app = applications.find_one({
        "_id": ObjectId(application_id),
        "email": payload["email"]
    })
    
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Check if resume updates are allowed based on current status
    allowed_stages = ["applied", "shortlisted"]
    current_status = app.get("status", "applied").lower()
    
    if current_status not in allowed_stages:
        raise HTTPException(
            status_code=403, 
            detail=f"Resume updates are not allowed at '{current_status}' stage. Updates allowed only during: {', '.join(allowed_stages)}"
        )
    
    # Get drive to check if it allows resume updates
    drive = drives.find_one({"_id": ObjectId(app["driveId"])})
    if drive and drive.get("allowResumeUpdates") == False:
        raise HTTPException(
            status_code=403,
            detail="This drive does not allow resume updates"
        )
    
    # Prepare resume update data
    resume_update = {
        "resumeId": resume_data.get("resumeId"),
        "resumeType": resume_data.get("resumeType", "drive-specific"),  # profile | drive-specific
        "resumeName": resume_data.get("resumeName"),
        "resumeSize": resume_data.get("resumeSize"),
        "resumeUrl": resume_data.get("resumeUrl"),
        "updatedAt": datetime.utcnow()
    }
    
    # Store previous resume in history
    if app.get("resume"):
        history_entry = {
            **app["resume"],
            "replacedAt": datetime.utcnow()
        }
        applications.update_one(
            {"_id": ObjectId(application_id)},
            {"$push": {"resumeHistory": history_entry}}
        )
    
    # Update application with new resume
    applications.update_one(
        {"_id": ObjectId(application_id)},
        {
            "$set": {
                "resume": resume_update,
                "lastResumeUpdate": datetime.utcnow()
            }
        }
    )
    
    # Send notification
    company = drive.get("company", "Company") if drive else "Company"
    create_notification(
        email=payload["email"],
        title=f"Resume Updated - {company}",
        message=f"Your resume for {company} application has been updated successfully.",
        notification_type="success",
        category="application",
        related_id=str(app["_id"]),
        action_url=f"/student/applications/{app['_id']}"
    )
    
    return {
        "message": "Resume updated successfully",
        "resume": resume_update
    }


# -----------------------------------------
# GET ROUND-WISE APPLICATION RESULTS
# Frontend: GET /applications/drive/{drive_id}/round-results
# -----------------------------------------
# @router.get("/drive/{drive_id}/round-results")
# def get_round_wise_results(drive_id: str, payload=Depends(student_auth)):
#     """
#     Get round-wise application results for a specific drive.
#     Shows which candidates progressed through each round of selection process.
#     """
#     # Validate ObjectId
#     if not ObjectId.is_valid(drive_id):
#         raise HTTPException(status_code=400, detail="Invalid drive ID")
    
#     # Get drive to fetch selection process
#     drive = drives.find_one({"_id": ObjectId(drive_id)})
#     if not drive:
#         raise HTTPException(status_code=404, detail="Drive not found")
    
#     # Get all applications for this drive (all students)
#     all_apps = list(applications.find({"driveId": drive_id}))
    
#     # Get selection process stages from drive
#     selection_process = drive.get("selectionProcess", [])
#     if isinstance(selection_process, str):
#         selection_process = [
#             stage.strip()
#             for stage in selection_process.split("→")
#             if stage.strip()
#         ]
#     if not selection_process:
#         selection_process = ["Online Test", "Technical Interview", "HR Interview"]  # Default
    
#     def map_round_result(result: str, app_status: str) -> str:
#         value = str(result or "").lower()
#         status_value = normalize_status(app_status)

#         if value == "selected":
#             return "Selected"
#         if value == "rejected":
#             return "Rejected"
#         if value == "withdrawn":
#             return "Withdrawn"
#         if value == "cleared":
#             return "Cleared"
#         if value == "appeared":
#             return "Appeared"

#         if status_value == "selected":
#             return "Selected"
#         if status_value == "rejected":
#             return "Rejected"
#         if status_value == "withdrawn":
#             return "Withdrawn"
#         return "Appeared"
    
#     current_student_email = str(payload.get("email", "")).lower()
#     current_student_app = next(
#         (app for app in all_apps if str(app.get("email", "")).lower() == current_student_email),
#         None,
#     )

#     def get_completed_steps_from_status(status: str, total_rounds: int) -> int:
#         value = normalize_status(status)
#         if value in {"withdrawn"}:
#             return 0
#         if value in {"applied", "pending"}:
#             return 1
#         if value in {"shortlisted"}:
#             return min(2, total_rounds)
#         if value in {"interview", "interview_scheduled"}:
#             return min(3, total_rounds)
#         if value in {"selected", "rejected"}:
#             return total_rounds
#         return 1

#     total_rounds = len(selection_process)

#     # Build candidate lists for each round
#     rounds_data = []
#     for round_idx, stage_name in enumerate(selection_process):
#         round_candidates = []
#         current_student_info = {
#             "isListed": False,
#             "status": None,
#             "reachedByOverallStatus": False,
#         }

#         if current_student_app:
#             completed_steps = get_completed_steps_from_status(current_student_app.get("status"), total_rounds)
#             current_student_info["reachedByOverallStatus"] = completed_steps > round_idx
        
#         for app in all_apps:
#             app_status = app.get("status", "applied")
#             round_progress = app.get("roundProgress") or []

#             # Preferred source: explicit round progress written during seeding/status updates
#             progress_for_round = next(
#                 (entry for entry in round_progress if entry.get("roundIndex") == round_idx),
#                 None,
#             )

#             if progress_for_round:
#                 is_current_student = str(app.get("email", "")).lower() == current_student_email
#                 mapped_status = map_round_result(progress_for_round.get("result"), app_status)
#                 student = {
#                     "sNo": len(round_candidates) + 1,
#                     "regdNo": app.get("rollno", "N/A"),
#                     "name": app.get("studentName", "Unknown"),
#                     "branch": app.get("branch", "N/A"),
#                     "status": mapped_status,
#                     "email": app.get("email"),
#                     "isCurrentStudent": is_current_student,
#                 }
#                 if is_current_student:
#                     current_student_info["isListed"] = True
#                     current_student_info["status"] = mapped_status
#                 round_candidates.append(student)
#                 continue

#             # Fallback for legacy applications without roundProgress
#             if round_idx == 0 and app_status not in {"withdrawn"}:
#                 is_current_student = str(app.get("email", "")).lower() == current_student_email
#                 mapped_status = map_round_result("appeared", app_status)
#                 student = {
#                     "sNo": len(round_candidates) + 1,
#                     "regdNo": app.get("rollno", "N/A"),
#                     "name": app.get("studentName", "Unknown"),
#                     "branch": app.get("branch", "N/A"),
#                     "status": mapped_status,
#                     "email": app.get("email"),
#                     "isCurrentStudent": is_current_student,
#                 }
#                 if is_current_student:
#                     current_student_info["isListed"] = True
#                     current_student_info["status"] = mapped_status
#                 round_candidates.append(student)
        
#         rounds_data.append({
#             "roundIndex": round_idx,
#             "roundName": stage_name,
#             "totalCandidates": len(round_candidates),
#             "candidates": round_candidates,
#             "currentStudent": current_student_info,
#         })
    
#     return {
#         "driveId": drive_id,
#         "company": drive.get("company"),
#         "position": drive.get("role"),
#         "totalRounds": len(rounds_data),
#         "rounds": rounds_data
#     }

# -----------------------------------------
# GET ROUND-WISE APPLICATION RESULTS
# Frontend: GET /applications/drive/{drive_id}/round-results
# -----------------------------------------
@router.get("/drive/{drive_id}/round-results")
def get_round_wise_results(drive_id: str, payload=Depends(student_auth)):
    """
    Get round-wise application results for a specific drive.
    Shows which candidates progressed through each round of selection process.
    """
    print("🚀🚀🚀 NEW VERSION IS RUNNING! 🚀🚀🚀")
    print(f"🔍 DEBUG: get_round_wise_results called for drive: {drive_id}")
    print(f"🔍 DEBUG: Current user: {payload.get('email')}")
    
    # Validate ObjectId
    if not ObjectId.is_valid(drive_id):
        raise HTTPException(status_code=400, detail="Invalid drive ID")
    
    # Get drive to fetch selection process
    drive = drives.find_one({"_id": ObjectId(drive_id)})
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    print(f"✅ Drive found: {drive.get('company')}")
    
    # Get all applications for this drive (all students)
    all_apps = list(applications.find({"driveId": drive_id}))
    print(f"📊 Found {len(all_apps)} applications")

    # Enrich section from profiles when application row lacks it
    emails = [str(app.get("email") or "").strip().lower() for app in all_apps if app.get("email")]
    section_by_email = {}
    if emails:
        for profile in profiles.find(
            {"email": {"$in": list({e for e in emails if e})}},
            {"email": 1, "section": 1, "division": 1, "sectionName": 1},
        ):
            key = str(profile.get("email") or "").strip().lower()
            if not key:
                continue
            section_by_email[key] = (
                profile.get("section")
                or profile.get("division")
                or profile.get("sectionName")
            )
    
    # Get selection process stages from drive (always list)
    selection_process = normalize_selection_process(drive.get("selectionProcess"))
    if not selection_process:
        selection_process = ["Online Test", "Technical Interview", "HR Interview"]  # Default
    
    print(f"📋 Selection process: {selection_process}")
    
    def map_round_result(result: str, app_status: str) -> str:
        value = str(result or "").lower()
        status_value = normalize_status(app_status)

        if value == "selected":
            return "Selected"
        if value in {"rejected", "failed"}:
            return "Rejected"
        if value == "withdrawn":
            return "Withdrawn"
        if value == "cleared":
            return "Cleared"
        if value == "appeared":
            return "Appeared"

        if status_value == "selected":
            return "Selected"
        if status_value == "rejected":
            return "Rejected"
        if status_value == "withdrawn":
            return "Withdrawn"
        return "Appeared"
    
    current_student_email = str(payload.get("email", "")).lower()
    print(f"👤 Current student: {current_student_email}")
    
    current_student_app = next(
        (app for app in all_apps if str(app.get("email", "")).lower() == current_student_email),
        None,
    )

    def get_completed_steps_from_status(status: str, total_rounds: int) -> int:
        value = normalize_status(status)
        if value in {"withdrawn"}:
            return 0
        if value in {"applied", "pending"}:
            return 1
        if value in {"shortlisted"}:
            return min(2, total_rounds)
        if value in {"interview", "interview_scheduled"}:
            return min(3, total_rounds)
        if value in {"selected", "rejected"}:
            return total_rounds
        return 1

    total_rounds = len(selection_process)

    # Build candidate lists for each round
    rounds_data = []
    for round_idx, stage_name in enumerate(selection_process):
        print(f"\n🔍 Building round {round_idx + 1}: {stage_name}")
        
        round_candidates = []
        current_student_info = {
            "isListed": False,
            "status": None,
            "reachedByOverallStatus": False,
        }

        if current_student_app:
            completed_steps = get_completed_steps_from_status(current_student_app.get("status"), total_rounds)
            current_student_info["reachedByOverallStatus"] = completed_steps > round_idx
        
        for app in all_apps:
            app_status = app.get("status", "applied")
            round_progress = app.get("roundProgress") or []
            app_email = app.get("email")
            
            # ✅ FIX: Use application data directly with correct field names
            regd_no = app.get("rollNo") or app.get("rollno") or "N/A"
            name = app.get("studentName") or "Unknown"
            branch = app.get("branch") or "N/A"
            section = (
                app.get("section")
                or app.get("division")
                or app.get("sectionName")
                or section_by_email.get(str(app_email or "").strip().lower())
                or "N/A"
            )

            print(f"  📝 App: {app_email}")
            print(f"     rollNo: {app.get('rollNo')}")
            print(f"     rollno: {app.get('rollno')}")
            print(f"     studentName: {app.get('studentName')}")
            print(f"     branch: {app.get('branch')}")
            print(f"     regd_no: {regd_no}")

            # Preferred source: explicit round progress written during seeding/status updates
            progress_for_round = next(
                (entry for entry in round_progress if entry.get("roundIndex") == round_idx),
                None,
            )

            is_finally_selected = (
                round_idx == total_rounds - 1
                and normalize_status(app_status) == "selected"
            )
            if progress_for_round or is_finally_selected:
                is_current_student = str(app_email or "").lower() == current_student_email
                mapped_status = map_round_result(
                    progress_for_round.get("result") if progress_for_round else None,
                    app_status,
                )
                if round_idx == total_rounds - 1:
                    normalized_app_status = normalize_status(app_status)
                    if normalized_app_status == "selected":
                        mapped_status = "Selected"
                    elif normalized_app_status == "rejected":
                        mapped_status = "Rejected"
                    elif normalized_app_status == "withdrawn":
                        mapped_status = "Withdrawn"
                    elif mapped_status == "Selected":
                        mapped_status = "Appeared"
                student = {
                    "sNo": len(round_candidates) + 1,
                    "regdNo": regd_no,  # ✅ FIXED: Now uses app.get("rollNo")
                    "name": name,
                    "branch": branch,
                    "section": section,
                    "status": mapped_status,
                    "applicationStatus": normalize_status(app_status),
                    "email": app_email,
                    "isCurrentStudent": is_current_student,
                }
                print(f"     ✅ Student created: {student}")
                if is_current_student:
                    current_student_info["isListed"] = True
                    current_student_info["status"] = mapped_status
                round_candidates.append(student)
                continue

            # Fallback for legacy applications without roundProgress
            if round_idx == 0 and app_status not in {"withdrawn"}:
                is_current_student = str(app_email or "").lower() == current_student_email
                mapped_status = map_round_result("appeared", app_status)
                student = {
                    "sNo": len(round_candidates) + 1,
                    "regdNo": regd_no,  # ✅ FIXED: Now uses app.get("rollNo")
                    "name": name,
                    "branch": branch,
                    "section": section,
                    "status": mapped_status,
                    "email": app_email,
                    "isCurrentStudent": is_current_student,
                }
                print(f"     ⚠️ Student created (fallback): {student}")
                if is_current_student:
                    current_student_info["isListed"] = True
                    current_student_info["status"] = mapped_status
                round_candidates.append(student)
        
        rounds_data.append({
            "roundIndex": round_idx,
            "roundName": stage_name,
            "totalCandidates": len(round_candidates),
            "candidates": round_candidates,
            "currentStudent": current_student_info,
        })
    
    print(f"\n✅ Returning {len(rounds_data)} rounds")
    
    return {
        "driveId": drive_id,
        "company": drive.get("company"),
        "position": drive.get("role"),
        "totalRounds": len(rounds_data),
        "rounds": rounds_data
    }

# -----------------------------------------
# GET APPLICATION RESUME HISTORY
# Frontend: GET /applications/{id}/resume/history
# -----------------------------------------
@router.get("/{application_id}/resume/history")
def get_resume_history(application_id: str, payload=Depends(student_auth)):
    """Get resume update history for an application"""
    if not ObjectId.is_valid(application_id):
        raise HTTPException(status_code=400, detail="Invalid application ID")
    
    app = applications.find_one({
        "_id": ObjectId(application_id),
        "email": payload["email"]
    })
    
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    current_resume = app.get("resume")
    history = app.get("resumeHistory", [])
    
    return {
        "current": current_resume,
        "history": history,
        "totalUpdates": len(history)
    }

