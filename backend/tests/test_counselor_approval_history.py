from datetime import datetime

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import modules.counselor.routes.approvals as approvals
from tests._fake_mongo import FakeCollection


@pytest.fixture
def approval_history_client(monkeypatch):
    app = FastAPI()
    app.include_router(approvals.router)
    users = FakeCollection()
    profiles = FakeCollection()
    audit_logs = FakeCollection()

    monkeypatch.setattr(approvals, "users", users)
    monkeypatch.setattr(approvals, "profiles", profiles)
    monkeypatch.setattr(approvals, "audit_logs", audit_logs)
    app.dependency_overrides[approvals.require_counselor] = lambda: {
        "email": "counselor@example.com",
        "role": "counselor",
    }

    return TestClient(app), users, profiles, audit_logs


def test_login_approval_history_is_scoped_to_the_current_counselor(approval_history_client):
    client, users, _, audit_logs = approval_history_client
    users.insert_one({
        "email": "student@example.com",
        "role": "student",
        "name": "Student One",
        "rollNumber": "23CS001",
    })
    audit_logs.insert_one({
        "event": "student_login_rejected",
        "studentEmail": "student@example.com",
        "by": "counselor@example.com",
        "reason": "Please correct your details.",
        "at": datetime(2026, 12, 1),
    })
    audit_logs.insert_one({
        "event": "student_login_rejected",
        "studentEmail": "other@example.com",
        "by": "another-counselor@example.com",
        "reason": "Other counselor decision",
        "at": datetime(2026, 12, 2),
    })

    response = client.get("/api/counselor/approvals/login?status=rejected")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["email"] == "student@example.com"
    assert response.json()[0]["status"] == "rejected"
    assert response.json()[0]["rejectionReason"] == "Please correct your details."
    assert response.json()[0]["rollNumber"] == "23CS001"


def test_personal_data_approval_history_includes_decision_metadata(approval_history_client):
    client, users, profiles, audit_logs = approval_history_client
    users.insert_one({
        "email": "student@example.com",
        "role": "student",
        "name": "Student One",
        "onboardingStatus": "verified",
    })
    profiles.insert_one({
        "email": "student@example.com",
        "branch": "CSE",
    })
    audit_logs.insert_one({
        "event": "student_personal_data_approved",
        "studentEmail": "student@example.com",
        "by": "counselor@example.com",
        "at": datetime(2026, 12, 3),
    })

    response = client.get("/api/counselor/approvals/personal_data?status=approved")

    assert response.status_code == 200
    assert response.json()[0]["status"] == "approved"
    assert response.json()[0]["decisionBy"] == "counselor@example.com"
    assert response.json()[0]["profile"]["branch"] == "CSE"


def test_approval_history_rejects_unknown_status(approval_history_client):
    client, _, _, _ = approval_history_client

    response = client.get("/api/counselor/approvals/login?status=archived")

    assert response.status_code == 400
