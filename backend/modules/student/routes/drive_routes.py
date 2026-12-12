from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from datetime import datetime
import uuid

from shared.core.database import drives, applications, profiles, db
from auth.auth_middleware import student_auth, admin_auth
from shared.middleware.auth import get_current_user, require_onboarding_complete
from shared.utils.eligibility import (
    check_eligibility,
    is_eligible as shared_is_eligible,
    is_drive_open_for_applications,
)
from shared.utils.application_status import initial_round_progress_on_apply
from typing import Optional
from pydantic import BaseModel

router = APIRouter(prefix="/drives", tags=["Drives"])

# Placement contacts collection
placement_contacts = db.placement_contacts

# Drive updates collection
drive_updates = db.drive_updates


# ----------------------------------
# PYDANTIC MODELS FOR DRIVE UPDATES
# ----------------------------------
class DriveUpdateCreate(BaseModel):
    content: str


# ----------------------------------
# HELPER: SERIALIZE DRIVE WITH TRANSPARENCY METRICS
# ----------------------------------
def serialize_drive(drive, include_metrics=True):
    try:
        drive_category = drive.get("driveCategory") or drive.get("driveType") or drive.get("drive_type") or ""
        base_data = {
            "id": str(drive["_id"]),
            "driveCode": drive.get("driveCode", ""),
            "company": drive.get("company", "Unknown Company"),
            "role": drive.get("role", "Position"),
            "purpose": drive.get("purpose", "Campus Placement"),
            "ctc": drive.get("ctc", 0),
            "ctcBreakdown": drive.get("ctcBreakdown", {}),
            "location": drive.get("location", []),
            "deadline": drive.get("deadline"),
            "postedDate": drive.get("postedDate"),
            "description": drive.get("description", ""),
            "selectionProcess": drive.get("selectionProcess", []),
            "requiredDocuments": drive.get("requiredDocuments", []),
            "eligibilityCriteria": drive.get("eligibilityCriteria", {}),
            "isExpired": drive.get("isExpired", False),
            "responsibilities": drive.get("responsibilities", []),
            "requiredSkills": drive.get("requiredSkills", []),
            "preferredSkills": drive.get("preferredSkills", []),
            "updates": drive.get("updates", []),
            "driveCategory": drive_category,
            "driveType": drive_category,
            "jobType": drive.get("jobType", "Full-time"),
            "benefits": drive.get("benefits", []),
            "bond": drive.get("bond", ""),
            "driveDate": drive.get("driveDate"),
            "status": drive.get("status", "active"),
            "contactName": drive.get("contactName", ""),
            "contactEmail": drive.get("contactEmail", ""),
            "contactPhone": drive.get("contactPhone", ""),
            "contactDesignation": drive.get("contactDesignation", ""),
            "contactOfficeHours": drive.get("contactOfficeHours", ""),
            "applyType": str(drive.get("applyType") or "INTERNAL").strip().upper() or "INTERNAL",
            "externalApplyUrl": drive.get("externalApplyUrl") or "",
            "externalInstructions": drive.get("externalInstructions") or "",
            "requiresProof": bool(drive.get("requiresProof") or False),
        }
    except Exception as e:
        print(f"[ERROR] Failed to create base_data for drive: {str(e)}")
        raise
    
    # Add contact person who announced this drive
    try:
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
                base_data["contactPerson"] = {
                    "id": str(contact_person["_id"]),
                    "name": contact_person.get("name"),
                    "role": contact_person.get("role"),
                    "department": contact_person.get("department"),
                    "email": contact_person.get("email"),
                    "phone": contact_person.get("phone"),
                    "officeHours": contact_person.get("officeHours"),
                    "responsibilities": contact_person.get("responsibilities", [])
                }
    except Exception as e:
        print(f"[ERROR] Failed to add contact person for drive {drive.get('company', 'Unknown')}: {str(e)}")
        # Don't fail the entire serialization if contact lookup fails
        pass
    
    # Add transparency metrics if requested
    if include_metrics:
        try:
            drive_id = str(drive["_id"])
            criteria = drive.get("eligibilityCriteria", {})
        
            # Calculate eligible count - use optimized query for valid profiles only
            valid_profiles = get_valid_student_profiles()
            eligible_count = sum(1 for p in valid_profiles if is_eligible(p, criteria))
            
            # Get application count - ensure we're using string driveId
            application_count = applications.count_documents({"driveId": drive_id})
            
            # Get unique viewed count (backward compatible with older viewCount field)
            viewed_by = drive.get("viewedBy", [])
            if isinstance(viewed_by, list):
                normalized_viewers = {
                    str(email).strip().lower()
                    for email in viewed_by
                    if isinstance(email, str) and email.strip()
                }
                view_count = len(normalized_viewers)
            else:
                view_count = 0

            if view_count == 0:
                view_count = drive.get("viewCount", 0)
            
            # Debug logging (can be removed in production)
            print(f"[METRICS] Drive: {drive.get('company')} | Eligible: {eligible_count} | Applied: {application_count} | Views: {view_count}")
            
            base_data["transparencyMetrics"] = {
                "eligibleCount": eligible_count,
                "viewCount": view_count,
                "appliedCount": application_count
            }
        except Exception as e:
            print(f"[ERROR] Failed to calculate metrics for drive {drive.get('company', 'Unknown')}: {str(e)}")
            import traceback
            traceback.print_exc()
            # Provide default metrics if calculation fails
            base_data["transparencyMetrics"] = {
                "eligibleCount": 0,
                "viewCount": 0,
                "appliedCount": 0
            }
    
    return base_data


# ----------------------------------
# HELPER: GET VALID STUDENT PROFILES
# ----------------------------------
def get_valid_student_profiles():
    """
    Get only complete/valid student profiles that can be considered for placement drives.
    This filters out incomplete profiles at the database level for efficiency.
    """
    # Query for profiles with all essential fields populated
    query = {
        "rollno": {"$exists": True, "$ne": "", "$ne": None},
        "branch": {"$exists": True, "$ne": "", "$ne": None},
        "$or": [
            {"year": {"$exists": True, "$ne": "", "$ne": None}},
            {"currentYear": {"$exists": True, "$ne": "", "$ne": None}}
        ],
        "cgpa": {"$exists": True, "$ne": None}
    }
    return list(profiles.find(query))


# ----------------------------------
# HELPER: CHECK ELIGIBILITY (shared with FE eligibilityChecker.js)
# ----------------------------------
def is_eligible(profile, criteria):
    """Check if a profile meets eligibility criteria (SSOT: shared.utils.eligibility)."""
    return shared_is_eligible(profile, criteria)


# ----------------------------------
# GET ALL DRIVES WITH FILTERS & SORTING
# ----------------------------------
@router.get("")
def get_all_drives(
    sort_by: str = "postedDate",  # postedDate, deadline, ctc, company
    order: str = "desc",  # asc, desc
    filter_eligible: bool = False,
    min_ctc: float = None,
    max_ctc: float = None,
    location: str = None,
    user=Depends(get_current_user)
):
    """Get all drives with optional filtering and sorting"""
    from shared.core.database import profiles
    
    try:
        # Base query - show only active drives for students.
        # Support legacy lowercase/title-case statuses and old documents with missing status.
        query = {
            "$or": [
                {"status": {"$in": ["active", "Active"]}},
                {"status": {"$exists": False}},
                {"status": None}
            ],
            "isExpired": {"$ne": True}
        }
        
        # Apply filters
        if min_ctc is not None:
            query["ctc"] = {"$gte": min_ctc}
        if max_ctc is not None:
            if "ctc" in query:
                query["ctc"]["$lte"] = max_ctc
            else:
                query["ctc"] = {"$lte": max_ctc}
        
        if location:
            query["location"] = {"$regex": location, "$options": "i"}
        
        # Get all drives
        all_drives = list(drives.find(query))
    except Exception as e:
        print(f"[ERROR] Failed to fetch drives: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to fetch drives: {str(e)}")
    
    # Filter by eligibility if requested
    if filter_eligible:
        email = user.get("email")
        profile = profiles.find_one({"email": email})
        
        print(f"[DEBUG] Eligibility filter requested for: {email}")
        print(f"[DEBUG] Profile found: {profile is not None}")
        
        if not profile:
            # If profile not found, return empty list (user needs to complete profile)
            print(f"[DEBUG] No profile found for {email}")
            return []
        
        print(f"[DEBUG] Profile data - branch: {profile.get('branch')}, year: {profile.get('year')}, cgpa: {profile.get('cgpa')}, rollno: {profile.get('rollno')}")
        
        eligible_drives = []
        for drive in all_drives:
            criteria = drive.get("eligibilityCriteria", {})
            is_elig = is_eligible(profile, criteria)
            if is_elig:
                eligible_drives.append(drive)
                print(f"[DEBUG] Drive {drive.get('company')} - ELIGIBLE")
            else:
                print(f"[DEBUG] Drive {drive.get('company')} - NOT ELIGIBLE - Criteria: {criteria}")
        
        print(f"[DEBUG] Total drives: {len(all_drives)}, Eligible: {len(eligible_drives)}")
        all_drives = eligible_drives
    
    # Sort drives
    from datetime import datetime
    
    sort_order = -1 if order == "desc" else 1
    sort_field_map = {
        "postedDate": "postedDate",
        "deadline": "deadline",
        "ctc": "ctc",
        "company": "company"
    }
    
    sort_field = sort_field_map.get(sort_by, "postedDate")
    
    # Helper function to convert date field to datetime for comparison
    def get_datetime_value(drive, field):
        value = drive.get(field)
        if value is None:
            return datetime(1970, 1, 1)  # Default for missing dates
        if isinstance(value, str):
            try:
                # Parse ISO format string: "2026-01-19T14:37:36.867000+00:00"
                dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
                # Remove timezone info to make all datetimes naive for comparison
                return dt.replace(tzinfo=None)
            except:
                return datetime(1970, 1, 1)
        # Already a datetime object - make it naive if it has timezone
        if hasattr(value, 'tzinfo') and value.tzinfo is not None:
            return value.replace(tzinfo=None)
        return value
    
    # Handle datetime fields vs other fields with proper defaults
    if sort_field in ["postedDate", "deadline"]:
        # For datetime fields, convert strings to datetime objects
        all_drives.sort(key=lambda x: get_datetime_value(x, sort_field), reverse=(sort_order == -1))
    elif sort_field == "ctc":
        # For numeric fields, use 0 as default
        all_drives.sort(key=lambda x: x.get(sort_field, 0), reverse=(sort_order == -1))
    else:
        # For string fields (company), use empty string
        all_drives.sort(key=lambda x: x.get(sort_field, ""), reverse=(sort_order == -1))
    
    # Serialize drives with error handling
    serialized_drives = []
    for d in all_drives:
        try:
            serialized_drives.append(serialize_drive(d))
        except Exception as e:
            print(f"[ERROR] Failed to serialize drive {d.get('company', 'Unknown')}: {str(e)}")
            import traceback
            traceback.print_exc()
            # Skip this drive and continue
            continue
    
    return serialized_drives


# ----------------------------------
# GET ACTIVE DRIVES
# ----------------------------------
@router.get("/active")
def get_active_drives(user=Depends(get_current_user)):
    try:
        # Only show active drives to students (not pending/rejected/closed).
        # Also include legacy documents where status is missing.
        active_drives = list(drives.find({
            "$or": [
                {"status": {"$in": ["active", "Active"]}},
                {"status": {"$exists": False}},
                {"status": None}
            ],
            "isExpired": {"$ne": True}
        }))
        serialized_drives = []
        for d in active_drives:
            try:
                serialized_drives.append(serialize_drive(d))
            except Exception as e:
                print(f"[ERROR] Failed to serialize active drive {d.get('company', 'Unknown')}: {str(e)}")
                import traceback
                traceback.print_exc()
                continue
        return serialized_drives
    except Exception as e:
        print(f"[ERROR] Failed to fetch active drives: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to fetch active drives: {str(e)}")


# ----------------------------------
# GET ACTIVE DRIVES WITH STUDENT APPLICATION STATUS
# ----------------------------------
@router.get("/with-applications/status")
def get_drives_with_application_status(user=Depends(get_current_user)):
    """
    Returns all active drives with the student's application status.
    Includes student identification (roll number, name, email, branch).
    """
    try:
        # Get student profile
        student_email = user.get("email")
        student_profile = profiles.find_one({"email": student_email})
        
        if not student_profile:
            raise HTTPException(status_code=404, detail="Student profile not found")
        
        # Extract student info
        student_info = {
            "email": student_email,
            "name": f"{student_profile.get('firstName', '')} {student_profile.get('lastName', '')}".strip(),
            "rollNumber": student_profile.get("rollNumber") or student_profile.get("rollno", "N/A"),
            "branch": student_profile.get("branch") or student_profile.get("department", "N/A"),
            "batch": student_profile.get("batch", "N/A"),
            "cgpa": student_profile.get("cgpa", "N/A")
        }
        
        # Get active drives
        active_drives = list(drives.find({
            "$or": [
                {"status": {"$in": ["active", "Active"]}},
                {"status": {"$exists": False}},
                {"status": None}
            ],
            "isExpired": {"$ne": True}
        }))
        
        # Get student's applications
        student_applications = list(applications.find({
            "email": student_email
        }, {"driveId": 1, "status": 1, "appliedAt": 1}))
        
        # Create a map of drive IDs to application status
        application_map = {}
        for app in student_applications:
            drive_id = str(app.get("driveId"))
            application_map[drive_id] = {
                "status": app.get("status", "applied"),
                "appliedAt": app.get("appliedAt")
            }
        
        # Serialize drives with application status
        result_drives = []
        for drive in active_drives:
            try:
                serialized = serialize_drive(drive)
                drive_id = str(drive["_id"])
                
                # Add application status
                serialized["hasApplied"] = drive_id in application_map
                if drive_id in application_map:
                    serialized["applicationStatus"] = application_map[drive_id]["status"]
                    serialized["appliedAt"] = application_map[drive_id]["appliedAt"]
                else:
                    serialized["applicationStatus"] = None
                    serialized["appliedAt"] = None
                
                result_drives.append(serialized)
            except Exception as e:
                print(f"[ERROR] Failed to serialize drive with application status {drive.get('company', 'Unknown')}: {str(e)}")
                import traceback
                traceback.print_exc()
                continue
        
        return {
            "success": True,
            "studentInfo": student_info,
            "drivesCount": len(result_drives),
            "appliedCount": len(application_map),
            "drives": result_drives
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR] Failed to fetch drives with application status: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to fetch drives with application status: {str(e)}")


# ----------------------------------
# GET DRIVE BY ID OR CODE
# ----------------------------------
@router.get("/{drive_id}")
def get_drive_by_id(drive_id: str, user=Depends(get_current_user)):
    drive = None

    if ObjectId.is_valid(drive_id):
        drive = drives.find_one({"_id": ObjectId(drive_id)})

    if not drive:
        drive = drives.find_one({"driveCode": drive_id})

    if not drive:
        return {
            "exists": False,
            "message": "Drive archived or removed"
        }
    
    # Increment unique view count once per student email
    viewer_email = user.get("email") if isinstance(user, dict) else None
    if viewer_email:
        viewer_email = viewer_email.strip().lower()
        drives.update_one(
            {"_id": drive["_id"], "viewedBy": {"$ne": viewer_email}},
            {
                "$addToSet": {"viewedBy": viewer_email},
                "$inc": {"viewCount": 1}
            }
        )
    else:
        drives.update_one(
            {"_id": drive["_id"]},
            {"$inc": {"viewCount": 1}}
        )
    
    # Reload drive with updated count
    drive = drives.find_one({"_id": drive["_id"]})

    return serialize_drive(drive)


# ----------------------------------
# GET DRIVE STATS
# ----------------------------------
@router.get("/{drive_id}/stats")
def get_drive_stats(drive_id: str, user=Depends(get_current_user)):
    drive = None
    if ObjectId.is_valid(drive_id):
        drive = drives.find_one({"_id": ObjectId(drive_id)})
    if not drive:
        drive = drives.find_one({"driveCode": drive_id})
    
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    drive_db_id = str(drive["_id"])
    criteria = drive.get("eligibilityCriteria", {})
    
    # Count total eligible students - use optimized query
    valid_profiles = get_valid_student_profiles()
    eligible_count = sum(1 for p in valid_profiles if is_eligible(p, criteria))
    
    # Count applications by status
    all_applications = list(applications.find({"driveId": drive_db_id}))
    total_applied = len(all_applications)
    shortlisted = sum(1 for a in all_applications if a.get("status") == "Shortlisted")
    interviewed = sum(1 for a in all_applications if a.get("status") == "Interviewed")
    selected = sum(1 for a in all_applications if a.get("status") == "Selected")
    
    # Calculate rates
    application_rate = (total_applied / eligible_count * 100) if eligible_count > 0 else 0
    selection_rate = (selected / total_applied * 100) if total_applied > 0 else 0
    
    return {
        "totalEligible": eligible_count,
        "totalApplied": total_applied,
        "shortlisted": shortlisted,
        "interviewed": interviewed,
        "selected": selected,
        "applicationRate": round(application_rate, 2),
        "selectionRate": round(selection_rate, 2)
    }


# ----------------------------------
# APPLY TO DRIVE
# ----------------------------------
@router.post("/{drive_id}/apply")
def apply_to_drive(drive_id: str, data: dict, user=Depends(require_onboarding_complete)):
    email = user["email"]

    drive = None
    if ObjectId.is_valid(drive_id):
        drive = drives.find_one({"_id": ObjectId(drive_id)})

    if not drive:
        drive = drives.find_one({"driveCode": drive_id})

    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")

    # External drives must use redirect + confirm flow (not internal apply form)
    if str(drive.get("applyType") or "INTERNAL").strip().upper() == "EXTERNAL":
        raise HTTPException(
            status_code=400,
            detail="This drive uses an external company application website. Use Apply on Company Website, then confirm in HireHub.",
        )

    drive_db_id = str(drive["_id"])
    drive_code = drive.get("driveCode")
    
    # Get student profile for additional information
    student_profile = profiles.find_one({"email": email})
    student_name = "Unknown Student"
    roll_no = "N/A"
    student_branch = "N/A"
    student_cgpa = 0.0
    student_phone = "N/A"
    
    if student_profile:
        first_name = student_profile.get("firstName", "").strip()
        last_name = student_profile.get("lastName", "").strip()

        student_name = f"{first_name} {last_name}".strip() or "Unknown Student"
        roll_no = student_profile.get("rollNo") or student_profile.get("rollNumber", "N/A")
        student_branch = student_profile.get("branch", "N/A")
        student_cgpa = student_profile.get("cgpa", 0.0)
        student_phone = student_profile.get("phone") or student_profile.get("phoneNumber", "N/A")

    # Prevent duplicate application
    if applications.find_one({"email": email, "driveId": drive_db_id}):
        raise HTTPException(status_code=400, detail="Already applied")

    # Drive must be open (Active) and within deadline
    open_ok, open_error = is_drive_open_for_applications(drive)
    if not open_ok:
        raise HTTPException(status_code=400, detail=open_error)

    if not student_profile:
        raise HTTPException(status_code=403, detail="Complete your profile before applying")

    # Full eligibility enforcement (aligned with frontend eligibilityChecker.js)
    eligibility = check_eligibility(student_profile, drive.get("eligibilityCriteria") or {})
    if not eligibility.get("isEligible"):
        reasons = eligibility.get("reasons") or ["Not eligible for this drive"]
        raise HTTPException(
            status_code=403,
            detail="; ".join(reasons),
        )

    # Use education data from student profile if frontend didn't provide it
    education_snapshot = data.get("educationSnapshot") or (student_profile.get("education") if student_profile else {}) or {}

    # --- Auto-fill section and academic years ---
    section_value = None
    if student_profile:
        section_value = student_profile.get("section") or student_profile.get("division") or student_profile.get("sectionName")

    # Derive start year from institutional email batch code (first two digits)
    start_year = None
    try:
        if student_profile and student_profile.get("email"):
            local = student_profile.get("email").split("@")[0]
            import re
            m = re.match(r"^(\d{2})", local)
            if m:
                batch = int(m.group(1))
                start_year = 2000 + batch
    except Exception as e:
        print(f"[WARN] Failed to derive start year from email: {e}")

    # Determine graduation year based on admission type
    graduation_year = None
    try:
        admission_type = (student_profile.get("admissionType") or student_profile.get("admission") or "").strip().lower() if student_profile else ""
        if start_year:
            if 'lateral' in admission_type:
                graduation_year = start_year + 3
            else:
                graduation_year = start_year + 4
        else:
            # Fallback to values present in profile
            graduation_year = (student_profile.get("expectedGraduation") or student_profile.get("graduationYear") or None)
    except Exception as e:
        print(f"[WARN] Failed to compute graduation year: {e}")

    # Save application with student details
    app_doc = {
        "email": email,
        "studentName": student_name,
        "rollNo": roll_no,
        "branch": student_branch,
        "cgpa": student_cgpa,
        "phone": student_phone,
        "driveId": drive_db_id,
        "driveCode": drive_code,
        "status": "applied",
        "currentRound": "Applied",  # Track application progress
        "appliedAt": datetime.utcnow().isoformat(),
        "appliedDate": datetime.utcnow(),  # Add datetime object for sorting
        "educationSnapshot": education_snapshot,
        # Auto-filled fields
        "section": section_value,
        "startYear": start_year,
        "graduationYear": graduation_year,
        "documents": data.get("documents", []),
        "agreedToTerms": bool(data.get("agreedToTerms", False)),
        "selectedDocumentSources": data.get("selectedDocumentSources", {}),
        "applicationSource": "student_portal",
        # R6 — seed round board + O2 email join key
        "roundProgress": initial_round_progress_on_apply(
            drive.get("selectionProcess"),
            updated_by=email,
        ),
        "studentEmail": email,
        "profileId": str(student_profile.get("_id")) if student_profile and student_profile.get("_id") else None,
    }

    # Ensure educationSnapshot.graduation has startYear and expectedGraduation when possible
    try:
        if isinstance(app_doc.get("educationSnapshot"), dict):
            grad = app_doc["educationSnapshot"].get("graduation") or {}
            if not grad.get("startYear") and start_year:
                grad["startYear"] = start_year
            if not grad.get("expectedGraduation") and graduation_year:
                grad["expectedGraduation"] = graduation_year
            app_doc["educationSnapshot"]["graduation"] = grad
    except Exception as e:
        print(f"[WARN] Could not patch education snapshot: {e}")
    
    # DEBUG: Log application data being saved
    print(f"[DEBUG APPLY_TO_DRIVE] Saving application:")
    print(f"  - Email: {email}")
    print(f"  - Student Name: {student_name}")
    print(f"  - Roll No: {roll_no}")
    print(f"  - DriveId: {drive_db_id}")
    print(f"  - DriveCode: {drive_code}")
    
    result = applications.insert_one(app_doc)
    
    # DEBUG: Verify it was saved
    saved_app = applications.find_one({"_id": result.inserted_id})
    print(f"[DEBUG APPLY_TO_DRIVE] Saved application document:")
    print(f"  - Saved driveId: {saved_app.get('driveId')}")
    print(f"  - Saved email: {saved_app.get('email')}")
    print(f"  - Saved studentName: {saved_app.get('studentName')}")
    print(f"  - Saved rollNo: {saved_app.get('rollNo')}")

    # Return the application ID so frontend can redirect to it
    return {
        "message": "Application submitted successfully",
        "applicationId": str(result.inserted_id),
        "driveId": drive_db_id
    }


# ----------------------------------
# GET ELIGIBLE STUDENTS FOR A DRIVE
# ----------------------------------
@router.get("/{drive_id}/eligible-students")
def get_eligible_students(drive_id: str, user=Depends(get_current_user)):
    """Get list of all eligible students for a drive"""
    try:
        drive = None
        if ObjectId.is_valid(drive_id):
            drive = drives.find_one({"_id": ObjectId(drive_id)})
        if not drive:
            drive = drives.find_one({"driveCode": drive_id})
        
        if not drive:
            raise HTTPException(status_code=404, detail="Drive not found")
        
        drive_db_id = str(drive["_id"])
        criteria = drive.get("eligibilityCriteria", {})
        user_email = user.get("email")
        
        # Get valid student profiles only - optimized query
        valid_profiles = get_valid_student_profiles()
        
        # Get all applications for this drive
        all_applications = list(applications.find({"driveId": drive_db_id}))
        applied_emails = {app.get("email") for app in all_applications if app.get("email") is not None}
        
        # DEBUG: Log application data
        print(f"[DEBUG GET_ELIGIBLE_STUDENTS] Drive ID: {drive_db_id}")
        print(f"[DEBUG GET_ELIGIBLE_STUDENTS] Found {len(all_applications)} applications")
        print(f"[DEBUG GET_ELIGIBLE_STUDENTS] Applied emails: {applied_emails}")
        print(f"[DEBUG GET_ELIGIBLE_STUDENTS] Current user email: {user_email}")
        
        # Get current user's profile
        user_profile = profiles.find_one({"email": user_email})
        user_rollno = user_profile.get("rollno") if user_profile else None
        
        # DEBUG: Check if current user is in valid profiles
        if user_profile:
            print(f"[DEBUG] Current user profile found:")
            print(f"  - rollno: {user_profile.get('rollno')}")
            print(f"  - branch: {user_profile.get('branch')}")  
            print(f"  - year: {user_profile.get('year') or user_profile.get('currentYear')}")
            print(f"  - cgpa: {user_profile.get('cgpa')}")
            is_in_valid = any(p.get('email') == user_email for p in valid_profiles)
            print(f"[DEBUG] Is current user in valid_profiles? {is_in_valid}")
        else:
            print(f"[DEBUG] No profile found for {user_email}")
        
        # Import users collection to get names
        from shared.core.database import users
        
        # Filter eligible students
        eligible_students = []
        for profile in valid_profiles:
            try:
                if is_eligible(profile, criteria):
                    email = profile.get("email")
                    rollno = profile.get("rollno")
                    has_applied = email in applied_emails
                    
                    # DEBUG: Log each student check
                    if email == user_email:
                        print(f"[DEBUG] Current user profile email: {email}")
                        print(f"[DEBUG] Is in applied_emails? {has_applied}")
                        print(f"[DEBUG] Applied emails list: {list(applied_emails)}")
                    
                    # Get name from users collection (firstName and lastName are stored there)
                    user_doc = users.find_one({"email": email})
                    first_name = user_doc.get("firstName", "") if user_doc else ""
                    last_name = user_doc.get("lastName", "") if user_doc else ""
                    
                    eligible_students.append({
                        "rollno": rollno,
                        "name": f"{first_name} {last_name}".strip() or "Unknown",
                        "branch": profile.get("branch"),
                        "year": profile.get("year") or profile.get("currentYear"),
                        "hasApplied": has_applied,
                        "isCurrentUser": rollno == user_rollno
                    })
            except Exception as e:
                print(f"[ERROR] Failed to process profile {profile.get('email', 'Unknown')}: {str(e)}")
                continue
        
        # Keep the logged-in student first whenever they are eligible.
        eligible_students.sort(key=lambda x: (
            not x["isCurrentUser"],
            not x["hasApplied"],
            x["rollno"] or ""
        ))
        
        return {
            "driveId": drive_db_id,
            "driveCode": drive.get("driveCode"),
            "totalEligible": len(eligible_students),
            "students": eligible_students
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR] get_eligible_students failed: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to fetch eligible students: {str(e)}")


# ----------------------------------
# PLACEMENT TEAM AUTH HELPER
# ----------------------------------
def placement_team_auth(user=Depends(student_auth)):
    """Check if user is a placement team member"""
    email = user.get("email")
    # Check if email exists in placement_contacts
    contact = placement_contacts.find_one({"email": email, "isAvailable": True})
    if not contact:
        # Also check case-insensitive
        contact = placement_contacts.find_one({
            "email": {"$regex": f"^{email}$", "$options": "i"},
            "isAvailable": True
        })
    if not contact:
        raise HTTPException(status_code=403, detail="Placement team access required")
    return user


# ----------------------------------
# CREATE DRIVE UPDATE (PLACEMENT TEAM ONLY)
# ----------------------------------
@router.post("/{drive_id}/updates")
def create_drive_update(
    drive_id: str,
    update_data: DriveUpdateCreate,
    user=Depends(placement_team_auth)
):
    """Create a new update for a drive (placement team only)"""
    drive = None
    if ObjectId.is_valid(drive_id):
        drive = drives.find_one({"_id": ObjectId(drive_id)})
    if not drive:
        drive = drives.find_one({"driveCode": drive_id})
    
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    drive_db_id = str(drive["_id"])
    email = user.get("email")
    
    # Get placement team member info
    contact = placement_contacts.find_one({"email": email, "isAvailable": True})
    if not contact:
        contact = placement_contacts.find_one({
            "email": {"$regex": f"^{email}$", "$options": "i"},
            "isAvailable": True
        })
    
    update_doc = {
        "driveId": drive_db_id,
        "driveCode": drive.get("driveCode"),
        "content": update_data.content,
        "postedBy": {
            "email": email,
            "name": contact.get("name") if contact else email,
            "role": contact.get("role") if contact else "Placement Team"
        },
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }
    
    result = drive_updates.insert_one(update_doc)
    update_doc["_id"] = result.inserted_id
    
    return {
        "id": str(update_doc["_id"]),
        "driveId": drive_db_id,
        "content": update_doc["content"],
        "postedBy": update_doc["postedBy"],
        "createdAt": update_doc["createdAt"].isoformat(),
        "updatedAt": update_doc["updatedAt"].isoformat()
    }


# ----------------------------------
# GET DRIVE UPDATES
# ----------------------------------
@router.get("/{drive_id}/updates")
def get_drive_updates(drive_id: str, user=Depends(get_current_user)):
    """Get all updates for a drive (reverse chronological order)"""
    drive = None
    if ObjectId.is_valid(drive_id):
        drive = drives.find_one({"_id": ObjectId(drive_id)})
    if not drive:
        drive = drives.find_one({"driveCode": drive_id})
    
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    
    drive_db_id = str(drive["_id"])
    
    # Get updates from the drive document's updates array (where CDC posts them)
    updates_from_drive = drive.get("updates", [])
    
    # Also get updates from drive_updates collection (if any legacy updates exist)
    updates_from_collection = list(drive_updates.find({"driveId": drive_db_id}).sort("createdAt", -1))
    
    # Convert drive array updates to consistent format
    formatted_drive_updates = []
    for update in updates_from_drive:
        # Safe datetime conversion
        created_at = None
        timestamp = update.get("timestamp")
        if timestamp:
            try:
                if hasattr(timestamp, 'isoformat'):
                    created_at = timestamp.isoformat()
                else:
                    created_at = str(timestamp)
            except:
                created_at = None
        
        formatted_drive_updates.append({
            "id": update.get("_id", str(uuid.uuid4())),
            "driveId": drive_db_id,
            "content": update.get("description", update.get("content", "")),
            "title": update.get("title", ""),
            "type": update.get("type", "announcement"),
            "postedBy": {
                "name": update.get("postedBy", "CDC Member"),
                "email": update.get("postedBy", ""),
                "role": "Placement Coordinator"
            },
            "createdAt": created_at,
            "updatedAt": None
        })
    
    # Convert collection updates to consistent format
    formatted_collection_updates = [
        {
            "id": str(update["_id"]),
            "driveId": update.get("driveId"),
            "content": update.get("content"),
            "title": update.get("title", ""),
            "type": update.get("type", "announcement"),
            "postedBy": update.get("postedBy", {}),
            "createdAt": update.get("createdAt").isoformat() if update.get("createdAt") else None,
            "updatedAt": update.get("updatedAt").isoformat() if update.get("updatedAt") else None
        }
        for update in updates_from_collection
    ]
    
    # Merge both sources and sort by createdAt descending
    all_updates = formatted_drive_updates + formatted_collection_updates
    all_updates.sort(key=lambda x: x["createdAt"] or "", reverse=True)
    
    return all_updates


# ----------------------------------
# EXTERNAL APPLICATION TRACKING (V1)
# ----------------------------------
class ExternalConfirmBody(BaseModel):
    choice: str  # applied | not_yet | wont_apply
    applicationRefId: Optional[str] = None
    proofNote: Optional[str] = None
    proofImage: Optional[str] = None  # data URL (image/*;base64,...) from email screenshot
    proofFileName: Optional[str] = None


@router.post("/{drive_id}/external/redirect")
def external_redirect(drive_id: str, user=Depends(require_onboarding_complete)):
    """Log outbound company-site click. Does NOT mark as applied. Returns tracked URL with ref."""
    from shared.utils.external_tracking import log_external_redirect_with_ref

    try:
        track = log_external_redirect_with_ref(drive_id, user["email"])
        return {"success": True, "data": track, "message": "External redirect logged"}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/{drive_id}/external/confirm")
def external_confirm(drive_id: str, body: ExternalConfirmBody, user=Depends(require_onboarding_complete)):
    """Student self-report after applying on company website."""
    from shared.utils.external_tracking import confirm_external_application

    try:
        track = confirm_external_application(
            drive_id,
            user["email"],
            choice=body.choice,
            application_ref_id=body.applicationRefId,
            proof_note=body.proofNote,
            proof_image=body.proofImage,
            proof_file_name=body.proofFileName,
        )
        return {"success": True, "data": track, "message": "External application confirmation saved"}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/{drive_id}/external/track")
def external_track(drive_id: str, user=Depends(require_onboarding_complete)):
    """Get current student's external track for a drive (if any)."""
    from shared.utils.external_tracking import get_student_track

    try:
        track = get_student_track(drive_id, user["email"])
        return {"success": True, "data": track}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
