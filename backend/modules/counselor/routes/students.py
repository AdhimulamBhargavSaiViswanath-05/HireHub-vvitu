"""
Counselor Students Management Routes
(Only assigned students)
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from bson import ObjectId
from datetime import datetime
import re
from fastapi.responses import FileResponse
import os

from shared.middleware.auth import require_counselor
from shared.core.database import users, profiles, applications, drives, documents
from shared.core.onboarding_contract import STUDENT_ONBOARDING_STATUS
from shared.utils.application_status import normalize_application_status

router = APIRouter(prefix="/api/counselor/students")


def normalize_status(status: str) -> str:
    """O4 — shared application status normalizer (unknown values stay lowercased)."""
    return normalize_application_status(status)


def build_application_match_query(email: str):
    normalized = str(email or "").strip().lower()
    if not normalized:
        return {"email": "__missing__"}
    return {
        "$or": [
            {"email": normalized},
            {"studentEmail": normalized},
            {"email": {"$regex": f"^{re.escape(normalized)}$", "$options": "i"}},
            {"studentEmail": {"$regex": f"^{re.escape(normalized)}$", "$options": "i"}},
        ]
    }


def build_email_match_query(field: str, email: str):
    normalized = str(email or "").strip().lower()
    if not normalized:
        return {field: "__missing__"}
    return {
        "$or": [
            {field: normalized},
            {field: {"$regex": f"^{re.escape(normalized)}$", "$options": "i"}},
        ]
    }


def get_counselor_or_404(counselor_id: str):
    counselor = users.find_one({"_id": ObjectId(counselor_id)})
    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")
    return counselor


def ensure_student_assigned_to_counselor(counselor: dict, student: dict):
    assigned = counselor.get("assignedStudents")
    assigned = assigned if isinstance(assigned, list) else []
    student_email = str(student.get("email") or "").strip().lower()
    if student_email not in {str(e).strip().lower() for e in assigned if str(e).strip()}:
        raise HTTPException(status_code=403, detail="Student not assigned to this counselor")


def is_student_verified_for_counselor(student_doc: dict) -> bool:
    status = normalize_status(student_doc.get("onboardingStatus"))
    return status in {
        normalize_status(STUDENT_ONBOARDING_STATUS["VERIFIED"]),
        normalize_status(STUDENT_ONBOARDING_STATUS["ACTIVE"]),
    } or bool(student_doc.get("isOnboardingComplete"))


@router.get("")
async def get_assigned_students(
    current_user: dict = Depends(require_counselor),
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None)
):
    """
    Get all students assigned to this counselor
    """
    counselor_id = current_user.get("sub")
    
    # Get counselor's assigned students
    counselor = get_counselor_or_404(counselor_id)
    
    assigned_emails = counselor.get("assignedStudents", [])
    
    if not assigned_emails:
        return {
            "success": True,
            "students": [],
            "total": 0
        }
    
    # Build query
    query = {"email": {"$in": assigned_emails}}
    
    if search:
        query["$and"] = [
            {"email": {"$in": assigned_emails}},
            {
                "$or": [
                    {"firstName": {"$regex": search, "$options": "i"}},
                    {"lastName": {"$regex": search, "$options": "i"}},
                    {"rollNumber": {"$regex": search, "$options": "i"}}
                ]
            }
        ]
    
    if status:
        query["placementStatus"] = status
    
    # Get students and keep only those who have completed counselor verification.
    student_users = list(users.find(
        {
            "role": "student",
            "email": {"$in": assigned_emails},
        },
        {"password": 0},
    ))
    verified_emails = {
        str(student.get("email") or "").strip().lower()
        for student in student_users
        if is_student_verified_for_counselor(student)
    }

    if not verified_emails:
        return {
            "success": True,
            "students": [],
            "total": 0,
            "message": "No verified counselees are available yet. Students will appear here after counselor verification is completed.",
        }

    query = {"email": {"$in": list(verified_emails)}}

    if search:
        query["$and"] = [
            {"email": {"$in": list(verified_emails)}},
            {
                "$or": [
                    {"firstName": {"$regex": search, "$options": "i"}},
                    {"lastName": {"$regex": search, "$options": "i"}},
                    {"rollNumber": {"$regex": search, "$options": "i"}}
                ]
            }
        ]

    if status:
        query["placementStatus"] = status

    students = list(profiles.find(query))
    
    # Enrich with application data + academic filters
    result = []
    for student in students:
        student_email = student.get("email")
        meta = student.get("studentEmailMeta") if isinstance(student.get("studentEmailMeta"), dict) else {}
        admission_year = student.get("admissionYear") or meta.get("admissionYear")
        try:
            admission_year = int(admission_year) if admission_year is not None and admission_year != "" else None
        except Exception:
            admission_year = None

        year_label = student.get("year") or student.get("currentYear") or ""
        year_number = None
        if isinstance(year_label, str) and year_label:
            lowered = year_label.lower()
            if "first" in lowered or lowered.startswith("1"):
                year_number = 1
            elif "second" in lowered or lowered.startswith("2"):
                year_number = 2
            elif "third" in lowered or lowered.startswith("3"):
                year_number = 3
            elif "final" in lowered or "fourth" in lowered or lowered.startswith("4"):
                year_number = 4
        if year_number is None and admission_year:
            from datetime import datetime
            now = datetime.utcnow()
            anchor = now.year if now.month >= 7 else now.year - 1
            year_number = max(1, min(4, anchor - admission_year + 1))
            labels = {1: "First Year", 2: "Second Year", 3: "Third Year", 4: "Final Year"}
            if not year_label:
                year_label = labels.get(year_number, "Final Year")

        program_code = student.get("programCode") or meta.get("programCode") or student.get("branch")
        branch_name = student.get("branchName") or meta.get("branchName") or student.get("branch")
        
        # Count applications
        app_count = applications.count_documents({"email": student_email})
        
        result.append({
            "id": str(student["_id"]),
            "rollNumber": student.get("rollNumber") or student.get("rollno"),
            "firstName": student.get("firstName"),
            "lastName": student.get("lastName"),
            "name": f"{student.get('firstName') or ''} {student.get('lastName') or ''}".strip() or student.get("name"),
            "email": student.get("email"),
            "branch": program_code or student.get("branch"),
            "programCode": program_code,
            "branchName": branch_name,
            "section": student.get("section"),
            "batch": student.get("batch"),
            "year": year_label,
            "yearNumber": year_number,
            "admissionYear": admission_year,
            "cgpa": student.get("cgpa"),
            "placementStatus": student.get("placementStatus", "active"),
            "appliedDrives": app_count,
        })
    
    return {
        "success": True,
        "students": result,
        "total": len(result)
    }


def _find_assigned_student_profile(counselor: dict, student_key: str):
    """Resolve profile by Mongo id or roll number; enforce assignment."""
    key = str(student_key or "").strip()
    if not key:
        return None

    student = None
    if ObjectId.is_valid(key):
        student = profiles.find_one({"_id": ObjectId(key)})

    if not student:
        student = profiles.find_one({
            "$or": [
                {"rollNumber": {"$regex": f"^{re.escape(key)}$", "$options": "i"}},
                {"rollno": {"$regex": f"^{re.escape(key)}$", "$options": "i"}},
            ]
        })

    if not student:
        return None

    ensure_student_assigned_to_counselor(counselor, student)
    return student


@router.get("/{student_id}")
async def get_student_details(
    student_id: str,
    current_user: dict = Depends(require_counselor)
):
    """
    Get detailed student profile (only if assigned to counselor).
    `student_id` may be profile ObjectId or roll number.
    """
    counselor_id = current_user.get("sub")
    
    # Verify student is assigned to counselor
    counselor = get_counselor_or_404(counselor_id)
    
    student = _find_assigned_student_profile(counselor, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student_user = users.find_one(
        {
            "email": str(student.get("email") or "").strip().lower(),
            "role": "student",
        },
        {"password": 0},
    ) or {}

    if not is_student_verified_for_counselor(student_user):
        raise HTTPException(
            status_code=403,
            detail="Student details are available after counselor verification is completed.",
        )
    
    # Get applications
    student_email = str(student.get("email") or "").strip().lower()
    student_apps = list(applications.find(build_application_match_query(student_email)).sort("appliedDate", -1))

    # Get linked parent details
    parent_user = users.find_one({
        "role": "parent",
        **build_email_match_query("childEmail", student_email)
    })

    # Prefer parent details saved on the student's profile (edited by student) when available
    profile_parent = student.get("parentDetails") if isinstance(student, dict) else None

    # Get profile documents (non drive-specific)
    student_roll_numbers = [
        str(student.get("rollNumber") or "").strip(),
        str(student.get("rollno") or "").strip(),
    ]
    student_roll_numbers = [roll for roll in student_roll_numbers if roll]

    profile_docs = list(documents.find({
        "$and": [
            {
                "$or": [
                    {"rollNumber": {"$in": student_roll_numbers}} if student_roll_numbers else {"email": "__missing__"},
                    {"email": student_email},
                    {"email": {"$regex": f"^{re.escape(student_email)}$", "$options": "i"}},
                ]
            },
            {
                "$or": [
                    {"driveId": {"$exists": False}},
                    {"driveId": None},
                    {"driveId": ""},
                ]
            }
        ]
    }))

    selected = len([a for a in student_apps if normalize_status(a.get("status")) == "selected"])
    shortlisted = len([a for a in student_apps if normalize_status(a.get("status")) == "shortlisted"])
    interviews = len([a for a in student_apps if normalize_status(a.get("status")) in {"interview", "interview_scheduled", "interviewed"}])
    rejected = len([a for a in student_apps if normalize_status(a.get("status")) == "rejected"])
    
    # build parent payload preferring profile_parent then parent_user
    parent_payload = {}
    if profile_parent and isinstance(profile_parent, dict) and (profile_parent.get('name') or profile_parent.get('email') or profile_parent.get('phone')):
        parent_payload = {
            "id": profile_parent.get("id") or None,
            "name": profile_parent.get("name") or "N/A",
            "email": profile_parent.get("email") or None,
            "phone": profile_parent.get("phone") or None,
            "relation": profile_parent.get("relation") or None,
        }
    elif parent_user:
        parent_payload = {
            "id": str(parent_user.get("_id")) if parent_user else None,
            "name": (
                f"{parent_user.get('firstName', '')} {parent_user.get('lastName', '')}".strip()
                or parent_user.get("name")
                or "N/A"
            ) if parent_user else "N/A",
            "email": parent_user.get("email") if parent_user else None,
            "phone": parent_user.get("phone") if parent_user else None,
            "relation": parent_user.get("relation") if parent_user else None,
        }
    else:
        parent_payload = {
            "id": None,
            "name": "N/A",
            "email": None,
            "phone": None,
            "relation": None,
        }

    return {
        "success": True,
        "student": {
            "id": str(student["_id"]),
            "rollNumber": student.get("rollNumber"),
            "firstName": student.get("firstName"),
            "lastName": student.get("lastName"),
            "email": student.get("email"),
            "phone": student.get("phone"),
            "branch": student.get("branch"),
            "batch": student.get("batch"),
            "cgpa": student.get("cgpa"),
            "placementStatus": student.get("placementStatus"),
            "resume": student.get("resume"),
            "skills": student.get("skills", []),
            "projects": student.get("projects", []),
            "experience": student.get("experience", []),
            "achievements": student.get("achievements", []),
            "education": student.get("education", {}),
            "certifications": student.get("certifications", []),
            "socialLinks": student.get("socialLinks", {}),
            "profilePhoto": student.get("profilePhoto"),
            "address": student.get("address", {}),
        },
        "parent": parent_payload,
        "applicationStats": {
            "total": len(student_apps),
            "selected": selected,
            "shortlisted": shortlisted,
            "interviews": interviews,
            "rejected": rejected,
        },
        "profileDocuments": [
            {
                "id": str(doc.get("_id")),
                "name": doc.get("name") or doc.get("fileName") or "Document",
                "documentType": doc.get("documentType") or "Document",
            }
            for doc in profile_docs
        ],
        "applications": [{
            "id": str(app["_id"]),
            "driveId": str(app.get("driveId", "")),
            "companyName": app.get("companyName", ""),
            "status": app.get("status"),
            "appliedDate": app.get("appliedDate")
        } for app in student_apps]
    }


@router.get("/{student_id}/documents/{document_id}/download")
async def download_student_profile_document_for_counselor(
    student_id: str,
    document_id: str,
    current_user: dict = Depends(require_counselor)
):
    counselor_id = current_user.get("sub")
    counselor = get_counselor_or_404(counselor_id)

    student = _find_assigned_student_profile(counselor, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if not ObjectId.is_valid(document_id):
        raise HTTPException(400, "Invalid document ID")

    student_email = str(student.get("email") or "").strip().lower()
    student_roll_numbers = [
        str(student.get("rollNumber") or "").strip(),
        str(student.get("rollno") or "").strip(),
    ]
    student_roll_numbers = [roll for roll in student_roll_numbers if roll]

    ownership_filter = {
        "$or": [
            {"rollNumber": {"$in": student_roll_numbers}} if student_roll_numbers else {"email": "__missing__"},
            {"email": student_email},
            {"email": {"$regex": f"^{re.escape(student_email)}$", "$options": "i"}},
        ]
    }

    doc = documents.find_one({
        "_id": ObjectId(document_id),
        **ownership_filter,
        "$or": [
            {"driveId": {"$exists": False}},
            {"driveId": None},
            {"driveId": ""},
        ]
    })

    if not doc:
        raise HTTPException(404, "Document not found")

    file_path = doc.get("filePath")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(404, "File not found on server")

    return FileResponse(
        path=file_path,
        filename=doc.get("fileName") or doc.get("name") or "document",
        media_type=doc.get("contentType") or "application/octet-stream"
    )


@router.get("/{student_id}/applications")
async def get_student_applications_for_counselor(
    student_id: str,
    status: Optional[str] = Query(None),
    current_user: dict = Depends(require_counselor)
):
    """Get full applications list for a selected assigned student (counselor view)."""
    counselor_id = current_user.get("sub")
    counselor = get_counselor_or_404(counselor_id)

    student = _find_assigned_student_profile(counselor, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student_email = str(student.get("email") or "").strip().lower()

    query = build_application_match_query(student_email)
    if status:
        query["status"] = status

    app_list = list(applications.find(query).sort("appliedDate", -1))

    formatted_apps = []
    for app in app_list:
        drive_id = app.get("driveId")
        drive_info = {}
        company_name = app.get("companyName") or "Unknown"
        role = app.get("role") or "N/A"
        package = app.get("package") or "N/A"

        if drive_id:
            try:
                drive = drives.find_one({"_id": ObjectId(drive_id)})
                if drive:
                    if not app.get("companyName"):
                        company_name = drive.get("company") or drive.get("companyName", "Unknown")
                    if not app.get("role"):
                        role = drive.get("role", "N/A")
                    if not app.get("package"):
                        package = drive.get("ctc") or drive.get("package", "N/A")

                    drive_info = {
                        "eligibilityCriteria": drive.get("eligibilityCriteria", {}),
                        "driveDate": drive.get("postedDate", None),
                        "lastDate": drive.get("deadline", None),
                        "jobDescription": drive.get("description", "N/A"),
                        "applyType": str(drive.get("applyType") or "INTERNAL").upper(),
                        "externalApplyUrl": drive.get("externalApplyUrl") or "",
                        "requiresProof": bool(drive.get("requiresProof") or False),
                    }
                    # Enrich from external track when present
                    try:
                        from shared.core.database import external_application_tracks
                        track = external_application_tracks.find_one(
                            {"driveId": str(drive_id), "email": student_email}
                        )
                        if track and not app.get("externalTrackStatus"):
                            app["externalTrackStatus"] = track.get("currentStatus")
                        if track and str(drive.get("applyType") or "").upper() == "EXTERNAL":
                            app["applyMode"] = "external"
                    except Exception:
                        pass
            except Exception:
                pass

        # also merge track-only if somehow application missing fields
        if not app.get("externalTrackStatus") and drive_id:
            try:
                from shared.core.database import external_application_tracks
                track = external_application_tracks.find_one(
                    {"driveId": str(drive_id), "email": student_email}
                )
                if track:
                    app["externalTrackStatus"] = track.get("currentStatus")
                    app["applyMode"] = "external"
            except Exception:
                pass

        formatted_apps.append({
            "id": str(app.get("_id")),
            "driveId": str(drive_id) if drive_id else None,
            "company": company_name,
            "companyName": company_name,
            "position": role,
            "role": role,
            "package": package,
            "status": app.get("status", "pending"),
            "appliedDate": app.get("appliedDate", datetime.utcnow()),
            "appliedAt": app.get("appliedAt") or app.get("appliedDate"),
            "driveCode": app.get("driveCode", "N/A"),
            "driveInfo": drive_info,
            "applyMode": app.get("applyMode") or (
                "external" if (drive_info or {}).get("applyType") == "EXTERNAL" else "internal"
            ),
            "externalTrackStatus": app.get("externalTrackStatus"),
            "externalApplyUrl": (drive_info or {}).get("externalApplyUrl") or "",
            "requiresProof": bool((drive_info or {}).get("requiresProof") or False),
        })

    return {
        "success": True,
        "count": len(formatted_apps),
        "student": {
            "id": str(student.get("_id")),
            "name": f"{student.get('firstName', '')} {student.get('lastName', '')}".strip(),
            "email": student_email,
            "rollNumber": student.get("rollNumber") or student.get("rollno") or "N/A"
        },
        "applications": formatted_apps
    }


@router.get("/{student_id}/applications/drive/{drive_id}/round-results")
async def get_student_round_results_for_counselor(
    student_id: str,
    drive_id: str,
    current_user: dict = Depends(require_counselor)
):
    """Return round-wise drive results for a selected assigned student (counselor view)."""
    counselor_id = current_user.get("sub")
    counselor = get_counselor_or_404(counselor_id)

    student = _find_assigned_student_profile(counselor, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student_email = str(student.get("email") or "").strip().lower()

    if not ObjectId.is_valid(drive_id):
        raise HTTPException(400, "Invalid drive ID")

    drive = drives.find_one({"_id": ObjectId(drive_id)})
    if not drive:
        raise HTTPException(404, "Drive not found")

    all_apps = list(applications.find({"driveId": drive_id}))
    selection_process = drive.get("selectionProcess", [])
    if not isinstance(selection_process, list):
        selection_process = []
    # Do not invent fake rounds when drive has none configured

    current_student_app = next(
        (
            app for app in all_apps
            if str(app.get("email") or app.get("studentEmail") or "").strip().lower() == student_email
        ),
        None,
    )

    def get_completed_steps_from_status(status: str, total_rounds: int) -> int:
        value = normalize_status(status)
        if value in {"withdrawn"}:
            return 0
        if value in {"applied", "pending", "in_review"}:
            return 1
        if value in {"shortlisted"}:
            return min(2, total_rounds)
        if value in {"interview", "interview_scheduled"}:
            return min(3, total_rounds)
        if value in {"selected", "rejected"}:
            return total_rounds
        return 1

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

    total_rounds = len(selection_process)
    rounds_data = []

    for round_idx, stage_name in enumerate(selection_process):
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
            app_email = str(app.get("email") or app.get("studentEmail") or "").strip().lower()

            progress_for_round = next(
                (entry for entry in round_progress if entry.get("roundIndex") == round_idx),
                None,
            )

            is_finally_selected = (
                round_idx == total_rounds - 1
                and normalize_status(app_status) == "selected"
            )
            if progress_for_round or is_finally_selected:
                is_current_student = app_email == student_email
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
                row = {
                    "sNo": len(round_candidates) + 1,
                    "regdNo": app.get("rollno") or app.get("rollNo", "N/A"),
                    "name": app.get("studentName", "Unknown"),
                    "branch": app.get("branch", "N/A"),
                    "status": mapped_status,
                    "applicationStatus": normalize_status(app_status),
                    "email": app.get("email") or app.get("studentEmail"),
                    "isCurrentStudent": is_current_student,
                }
                if is_current_student:
                    current_student_info["isListed"] = True
                    current_student_info["status"] = mapped_status
                round_candidates.append(row)
                continue

            if round_idx == 0 and normalize_status(app_status) not in {"withdrawn"}:
                is_current_student = app_email == student_email
                mapped_status = map_round_result("appeared", app_status)
                row = {
                    "sNo": len(round_candidates) + 1,
                    "regdNo": app.get("rollno") or app.get("rollNo", "N/A"),
                    "name": app.get("studentName", "Unknown"),
                    "branch": app.get("branch", "N/A"),
                    "status": mapped_status,
                    "email": app.get("email") or app.get("studentEmail"),
                    "isCurrentStudent": is_current_student,
                }
                if is_current_student:
                    current_student_info["isListed"] = True
                    current_student_info["status"] = mapped_status
                round_candidates.append(row)

        rounds_data.append({
            "roundIndex": round_idx,
            "roundName": stage_name,
            "totalCandidates": len(round_candidates),
            "candidates": round_candidates,
            "currentStudent": current_student_info,
        })

    return {
        "driveId": drive_id,
        "company": drive.get("company"),
        "position": drive.get("role"),
        "totalRounds": len(rounds_data),
        "rounds": rounds_data,
    }
