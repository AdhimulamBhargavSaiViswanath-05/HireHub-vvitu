import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import modules.cdc.routes.auth as cdc_auth
import modules.cdc_director.routes.auth as director_auth
import shared.middleware.auth as auth_module


class FakeUsers:
    def __init__(self, role):
        self.user = {
            "email": f"{role}@example.com",
            "role": role,
            "name": "New CDC User",
            "onboardingStatus": "pending_passkey_confirmation",
            "isOnboardingComplete": False,
            "isActive": False,
        }

    def find_one(self, query):
        if query.get("role") == self.user["role"] and query.get("email") == self.user["email"]:
            return self.user
        return None

    def update_one(self, query, update):
        self.user.update(update["$set"])

    def count_documents(self, query):
        return 0


@pytest.fixture
def onboarding_client(monkeypatch):
    app = FastAPI()
    app.include_router(cdc_auth.router)
    app.include_router(director_auth.router)
    users = {
        "cdc_member": FakeUsers("cdc_member"),
        "cdc_director": FakeUsers("cdc_director"),
    }

    monkeypatch.setattr(cdc_auth, "users", users["cdc_member"])
    monkeypatch.setattr(director_auth, "users", users["cdc_director"])
    monkeypatch.setattr(cdc_auth, "get_cdc_onboarding_passkey", lambda: "test-passkey")
    monkeypatch.setattr(director_auth, "get_cdc_onboarding_passkey", lambda: "test-passkey")
    monkeypatch.setattr(cdc_auth, "get_cdc_onboarding_team_name", lambda: "Placement Team")
    monkeypatch.setattr(director_auth, "get_cdc_onboarding_team_name", lambda: "Placement Team")

    return TestClient(app), users


@pytest.mark.parametrize(
    ("role", "base_path"),
    [
        ("cdc_member", "/api/cdc/auth"),
        ("cdc_director", "/api/director/auth"),
    ],
)
def test_pending_cdc_user_can_access_onboarding_endpoints(onboarding_client, monkeypatch, role, base_path):
    client, users = onboarding_client
    pending_user = {
        "email": users[role].user["email"],
        "role": role,
        "name": users[role].user["name"],
        "isOnboardingComplete": False,
        "onboardingStatus": "pending_passkey_confirmation",
        "isActive": False,
    }
    monkeypatch.setattr(auth_module, "get_current_user", lambda token: pending_user)
    headers = {"Authorization": "Bearer valid-test-token"}

    status_response = client.get(f"{base_path}/onboarding/status", headers=headers)
    assert status_response.status_code == 200
    assert status_response.json()["onboardingStatus"] == "pending_passkey_confirmation"

    resolve_response = client.post(
        f"{base_path}/onboarding/resolve-passkey",
        headers=headers,
        json={"passkey": "test-passkey"},
    )
    assert resolve_response.status_code == 200

    complete_response = client.post(
        f"{base_path}/onboarding/complete",
        headers=headers,
        json={
            "name": "Updated Name",
            "title": "Dr.",
            "designation": "Coordinator",
            "phone": "555-0100",
            "passkey": "test-passkey",
        },
    )
    assert complete_response.status_code == 200
    assert complete_response.json()["user"]["isOnboardingComplete"] is True
    assert users[role].user["isActive"] is True


@pytest.mark.parametrize(
    ("request_role", "base_path"),
    [
        ("cdc_director", "/api/cdc/auth"),
        ("cdc_member", "/api/director/auth"),
    ],
)
def test_cdc_onboarding_endpoints_reject_wrong_role(onboarding_client, monkeypatch, request_role, base_path):
    client, users = onboarding_client
    current_user = {
        "email": users[request_role].user["email"],
        "role": request_role,
        "isOnboardingComplete": False,
        "onboardingStatus": "pending_passkey_confirmation",
        "isActive": False,
    }
    monkeypatch.setattr(auth_module, "get_current_user", lambda token: current_user)

    response = client.get(
        f"{base_path}/onboarding/status",
        headers={"Authorization": "Bearer valid-test-token"},
    )
    assert response.status_code == 403


@pytest.mark.parametrize(
    "base_path",
    ["/api/cdc/auth", "/api/director/auth"],
)
def test_cdc_onboarding_endpoints_reject_unauthenticated_requests(onboarding_client, base_path):
    client, _ = onboarding_client

    response = client.get(f"{base_path}/onboarding/status")

    assert response.status_code == 401


@pytest.mark.parametrize(
    ("role", "base_path"),
    [
        ("cdc_member", "/api/cdc/auth"),
        ("cdc_director", "/api/director/auth"),
    ],
)
def test_pending_cdc_users_remain_blocked_from_operational_apis(onboarding_client, monkeypatch, role, base_path):
    client, users = onboarding_client
    pending_user = {
        "email": users[role].user["email"],
        "role": role,
        "isOnboardingComplete": False,
        "onboardingStatus": "pending_passkey_confirmation",
        "isActive": False,
    }
    monkeypatch.setattr(auth_module, "get_current_user", lambda token: pending_user)

    response = client.get(
        f"{base_path}/me",
        headers={"Authorization": "Bearer valid-test-token"},
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    ("is_onboarding_complete", "onboarding_status", "is_active"),
    [
        (True, "active", False),
        (False, "active", True),
        (True, "pending_passkey_confirmation", True),
    ],
)
@pytest.mark.parametrize(
    ("role", "base_path"),
    [
        ("cdc_member", "/api/cdc/auth"),
        ("cdc_director", "/api/director/auth"),
    ],
)
def test_cdc_operational_apis_require_active_completed_onboarding(
    onboarding_client,
    monkeypatch,
    role,
    base_path,
    is_onboarding_complete,
    onboarding_status,
    is_active,
):
    client, users = onboarding_client
    current_user = {
        "email": users[role].user["email"],
        "role": role,
        "isOnboardingComplete": is_onboarding_complete,
        "onboardingStatus": onboarding_status,
        "isActive": is_active,
    }
    monkeypatch.setattr(auth_module, "get_current_user", lambda token: current_user)

    response = client.get(
        f"{base_path}/me",
        headers={"Authorization": "Bearer valid-test-token"},
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    ("role", "guard"),
    [
        ("cdc_member", auth_module.require_cdc_member),
        ("cdc_director", auth_module.require_cdc_director),
    ],
)
def test_active_onboarded_cdc_users_pass_operational_guard(onboarding_client, monkeypatch, role, guard):
    _, users = onboarding_client
    active_user = {
        "email": users[role].user["email"],
        "role": role,
        "isOnboardingComplete": True,
        "onboardingStatus": "active",
        "isActive": True,
    }
    monkeypatch.setattr(auth_module, "get_current_user", lambda token: active_user)

    assert guard("valid-test-token") == active_user
