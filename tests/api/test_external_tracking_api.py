"""
API / integration tests — External Application Tracking end-to-end against live Mongo.

Seeds disposable users/drives with prefix `exttrack.` and cleans them up.
Skips cleanly if Mongo is unavailable.
"""
from __future__ import annotations

from datetime import datetime, timedelta

import pytest
from bson import ObjectId

from tests._helpers import make_drive_criteria, mint_access_token


pytestmark = [pytest.mark.api, pytest.mark.integration]

PREFIX = "exttrack."
STUDENT_EMAIL = f"{PREFIX}student@vvit.net"
CDC_EMAIL = f"{PREFIX}cdc@vvit.net"


@pytest.fixture()
def mongo_ready():
    try:
        from shared.core.database import client

        client.admin.command("ping")
    except Exception as exc:
        pytest.skip(f"MongoDB not available: {exc}")


@pytest.fixture()
def seeded_external(mongo_ready, settings):
    from shared.core.database import (
        applications,
        drives,
        external_application_tracks,
        profiles,
        users,
    )

    # Cleanup leftovers from prior runs
    users.delete_many({"email": {"$regex": f"^{PREFIX}"}})
    profiles.delete_many({"email": {"$regex": f"^{PREFIX}"}})
    drives.delete_many({"company": {"$regex": "^EXTTRACK "}})
    applications.delete_many({"email": {"$regex": f"^{PREFIX}"}})
    external_application_tracks.delete_many({"email": {"$regex": f"^{PREFIX}"}})

    users.insert_one(
        {
            "email": STUDENT_EMAIL,
            "role": "student",
            "isOnboardingComplete": True,
            "status": "verified",
            "createdAt": datetime.utcnow(),
        }
    )
    users.insert_one(
        {
            "email": CDC_EMAIL,
            "role": "cdc_member",
            "isActive": True,
            "isOnboardingComplete": True,
            "onboardingStatus": "active",
            "status": "active",
            "createdAt": datetime.utcnow(),
        }
    )
    profiles.insert_one(
        {
            "email": STUDENT_EMAIL,
            "firstName": "Ext",
            "lastName": "Tracker",
            "rollNo": "EXT001",
            "rollNumber": "EXT001",
            "rollno": "EXT001",
            "branch": "CSE",
            "cgpa": 8.8,
            "currentYear": "Final Year",
            "gender": "Female",
            "phone": "9000000001",
            "personalEmail": "ext.personal@example.com",
            "activeBacklogs": 0,
            "backlogs": 0,
        }
    )

    drive_id = ObjectId()
    drives.insert_one(
        {
            "_id": drive_id,
            "company": "EXTTRACK Demo Corp",
            "role": "SDE Intern",
            "description": "External apply test drive for automated suite.",
            "status": "Active",
            "isExpired": False,
            "applyType": "EXTERNAL",
            "externalApplyUrl": "https://careers.example.com/exttrack",
            "externalInstructions": "Apply externally then confirm in HireHub.",
            "requiresProof": False,
            "deadline": datetime.utcnow() + timedelta(days=14),
            "eligibilityCriteria": make_drive_criteria(branches=["CSE", "CSM"], minCGPA=7.0),
            "selectionProcess": ["OA", "Tech", "HR"],
            "driveCode": "EXTTRACK-001",
            "applicantCount": 0,
            "announcedBy": CDC_EMAIL,
            "createdBy": CDC_EMAIL,
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
        }
    )

    student_token = mint_access_token(
        email=STUDENT_EMAIL,
        role="student",
        secret=settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
        minutes=120,
    )
    cdc_token = mint_access_token(
        email=CDC_EMAIL,
        role="cdc_member",
        secret=settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
        minutes=120,
    )

    yield {
        "drive_id": str(drive_id),
        "student_token": student_token,
        "cdc_token": cdc_token,
    }

    # Teardown
    external_application_tracks.delete_many({"email": {"$regex": f"^{PREFIX}"}})
    applications.delete_many({"email": {"$regex": f"^{PREFIX}"}})
    drives.delete_one({"_id": drive_id})
    profiles.delete_many({"email": {"$regex": f"^{PREFIX}"}})
    users.delete_many({"email": {"$regex": f"^{PREFIX}"}})


def test_external_redirect_confirm_funnel_import(client, seeded_external):
    drive_id = seeded_external["drive_id"]
    student_headers = {"Authorization": f"Bearer {seeded_external['student_token']}"}
    cdc_headers = {"Authorization": f"Bearer {seeded_external['cdc_token']}"}

    # 1) Redirect — click only
    r1 = client.post(f"/api/student/drives/{drive_id}/external/redirect", headers=student_headers)
    assert r1.status_code == 200, r1.text
    body1 = r1.json()
    assert body1.get("success") is True
    assert body1["data"]["currentStatus"] == "LINK_CLICKED_PENDING"

    # Internal apply must be rejected for external drives
    r_block = client.post(
        f"/api/student/drives/{drive_id}/apply",
        headers=student_headers,
        json={"agreedToTerms": True},
    )
    assert r_block.status_code == 400
    assert "external" in (r_block.json().get("detail") or "").lower()

    # 2) Confirm applied
    r2 = client.post(
        f"/api/student/drives/{drive_id}/external/confirm",
        headers=student_headers,
        json={"choice": "applied", "applicationRefId": "REF-EXT-1"},
    )
    assert r2.status_code == 200, r2.text
    body2 = r2.json()
    assert body2["data"]["currentStatus"] in {"SELF_REPORTED_APPLIED", "PROOF_SUBMITTED"}
    assert body2["data"].get("applicationId")

    # 3) Track GET
    r3 = client.get(f"/api/student/drives/{drive_id}/external/track", headers=student_headers)
    assert r3.status_code == 200
    assert r3.json()["data"]["currentStatus"] in {"SELF_REPORTED_APPLIED", "PROOF_SUBMITTED"}

    # 4) Funnel for CDS
    r4 = client.get(f"/api/cdc/notifications/{drive_id}/external-funnel", headers=cdc_headers)
    assert r4.status_code == 200, r4.text
    funnel = r4.json()["data"]
    assert funnel["isExternal"] is True
    assert funnel["clicked"] >= 1
    assert funnel["selfReported"] >= 1

    # 5) Company CSV import → company confirmed
    r5 = client.post(
        f"/api/cdc/notifications/{drive_id}/external-import",
        headers=cdc_headers,
        json={
            "listType": "shortlist",
            "rows": [
                {
                    "rollNo": "EXT001",
                    "email": STUDENT_EMAIL,
                    "status": "shortlisted",
                    "round": "OA",
                }
            ],
        },
    )
    assert r5.status_code == 200, r5.text
    imported = r5.json()["data"]
    assert imported["matched"] == 1
    assert imported["funnel"]["companyConfirmed"] >= 1

    # 6) My applications includes external mode
    r6 = client.get("/api/student/applications/me", headers=student_headers)
    assert r6.status_code == 200, r6.text
    apps = r6.json()
    assert isinstance(apps, list)
    match = next((a for a in apps if a.get("driveId") == drive_id), None)
    assert match is not None
    assert match.get("applyMode") == "external"
    assert match.get("externalTrackStatus") == "COMPANY_CONFIRMED"


def test_external_v2_v3_endpoints(client, seeded_external):
    drive_id = seeded_external["drive_id"]
    student_headers = {"Authorization": f"Bearer {seeded_external['student_token']}"}
    cdc_headers = {"Authorization": f"Bearer {seeded_external['cdc_token']}"}

    r_redir = client.post(f"/api/student/drives/{drive_id}/external/redirect", headers=student_headers)
    assert r_redir.status_code == 200
    tracked = r_redir.json()["data"].get("trackedExternalUrl") or ""
    assert "hh_ref=" in tracked

    # Force reminder (click is recent otherwise)
    r_rem = client.post(
        f"/api/cdc/notifications/{drive_id}/external-reminders",
        headers=cdc_headers,
        json={"hours": 24, "force": True},
    )
    assert r_rem.status_code == 200, r_rem.text
    assert r_rem.json()["data"]["sent"] >= 1

    r_tok = client.post(
        f"/api/cdc/notifications/{drive_id}/external-employer-token",
        headers=cdc_headers,
    )
    assert r_tok.status_code == 200
    token = r_tok.json()["data"]["token"]
    upload_path = r_tok.json()["data"]["uploadPath"]

    r_info = client.get(upload_path)
    assert r_info.status_code == 200
    assert r_info.json()["data"]["driveId"] == drive_id

    r_upload = client.post(
        upload_path,
        json={
            "listType": "applicants",
            "rows": [{"email": STUDENT_EMAIL, "rollNo": "EXT001", "status": "applied"}],
            "companyContact": "hr@example.com",
        },
    )
    assert r_upload.status_code == 200, r_upload.text
    assert r_upload.json()["data"]["matched"] >= 1

    r_ats = client.post(
        f"/api/cdc/notifications/{drive_id}/external-ats-secret",
        headers=cdc_headers,
    )
    assert r_ats.status_code == 200
    secret = r_ats.json()["data"]["secret"]
    webhook_path = r_ats.json()["data"]["webhookPath"]

    r_hook = client.post(
        webhook_path,
        headers={"X-HireHub-Secret": secret},
        json={
            "listType": "shortlist",
            "rows": [{"email": STUDENT_EMAIL, "rollNo": "EXT001", "status": "shortlisted"}],
        },
    )
    assert r_hook.status_code == 200, r_hook.text

    r_bad = client.post(
        webhook_path,
        headers={"X-HireHub-Secret": "nope"},
        json={"email": STUDENT_EMAIL},
    )
    assert r_bad.status_code == 401

    r_man = client.post(
        f"/api/cdc/notifications/{drive_id}/external-manual-status",
        headers=cdc_headers,
        json={"rollNo": "EXT001", "status": "interview", "note": "Phone update", "currentRound": "Tech"},
    )
    assert r_man.status_code == 200, r_man.text

    r_exp = client.get(f"/api/cdc/notifications/{drive_id}/external-export", headers=cdc_headers)
    assert r_exp.status_code == 200
    data = r_exp.json()["data"]
    assert "funnel" in data and "rows" in data
    assert data["funnel"].get("unverifiedByEmployer") is False
    assert len(data["rows"]) >= 1


def test_external_endpoints_require_auth(client, mongo_ready):
    fake_id = str(ObjectId())
    assert client.post(f"/api/student/drives/{fake_id}/external/redirect").status_code in {401, 403}
    assert client.get(f"/api/cdc/notifications/{fake_id}/external-funnel").status_code in {401, 403}
