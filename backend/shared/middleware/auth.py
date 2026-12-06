"""
Unified Authentication Middleware
Works with the unified JWT tokens created by the auth system.
Always re-validates role / identity against the users collection.
"""
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from bson import ObjectId
from shared.core.config import SECRET_KEY, ALGORITHM
from shared.core.database import users, profiles

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def _load_db_user(email: str, preferred_role: str | None = None):
    if not email:
        return None
    query = {"email": email}
    if preferred_role:
        query["role"] = preferred_role
    doc = users.find_one(query)
    if doc:
        return doc
    # Fallback without role preference (legacy tokens)
    return users.find_one({"email": email})


def get_current_user(token: str = Depends(oauth2_scheme)):
    """
    Base authentication — validates JWT then binds identity to DB user.
    Role always comes from the database when a user record exists.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

        sub = payload.get("sub")
        email = payload.get("email")
        token_role = payload.get("role")

        if not email:
            raise HTTPException(401, "Invalid token")

        db_user = None
        if sub:
            try:
                db_user = users.find_one({"_id": ObjectId(sub)})
            except Exception:
                db_user = None
        if not db_user:
            db_user = _load_db_user(email, token_role)

        if not db_user:
            raise HTTPException(401, "User not found")

        role = db_user.get("role") or token_role
        if not role:
            raise HTTPException(401, "Invalid user role")

        # Prefer profile roll when JWT omits it
        roll_number = payload.get("rollNumber") or db_user.get("rollNumber")
        if not roll_number and role == "student":
            profile = profiles.find_one({"email": email}) or {}
            roll_number = (
                profile.get("rollNumber")
                or profile.get("rollNo")
                or profile.get("rollno")
            )

        return {
            "sub": str(db_user.get("_id") or sub or ""),
            "email": email,
            "role": role,
            "rollNumber": roll_number,
            "department": payload.get("department") or db_user.get("department") or db_user.get("branch"),
            "specialization": payload.get("specialization") or db_user.get("specialization"),
            "isOnboardingComplete": bool(db_user.get("isOnboardingComplete")),
            "onboardingStatus": db_user.get("onboardingStatus"),
            "isActive": db_user.get("isActive"),
        }

    except HTTPException:
        raise
    except JWTError:
        raise HTTPException(401, "Invalid or expired token")


def _require_staff_onboarded(user: dict, roles: set[str]):
    """CDC / director operational routes require active, completed onboarding."""
    role = user.get("role")
    if role not in roles:
        raise HTTPException(403, "Insufficient role")
    status = str(user.get("onboardingStatus") or "").lower()
    if (
        not user.get("isActive")
        or not user.get("isOnboardingComplete")
        or status not in {"active", "verified", "approved"}
    ):
        raise HTTPException(403, "Active, completed CDC onboarding required")
    return user


def _require_cdc_role(user: dict, role: str):
    """Require an authenticated CDC identity without requiring onboarding completion."""
    if user.get("role") != role:
        raise HTTPException(403, "Insufficient role")
    return user


def require_student(token: str = Depends(oauth2_scheme)):
    """Student authentication - requires student role from DB"""
    user = get_current_user(token)
    if user.get("role") != "student":
        raise HTTPException(403, "Student access required")
    return user


def require_cdc_member(token: str = Depends(oauth2_scheme)):
    """
    CDC Member authentication - requires cdc_member or cdc_director role
    """
    user = get_current_user(token)
    return _require_staff_onboarded(user, {"cdc_member", "cdc_director"})


def require_cdc_director(token: str = Depends(oauth2_scheme)):
    """CDC Director authentication"""
    user = get_current_user(token)
    return _require_staff_onboarded(user, {"cdc_director"})


def require_cdc_member_onboarding(token: str = Depends(oauth2_scheme)):
    """Authenticate CDC members for onboarding-only endpoints."""
    user = get_current_user(token)
    return _require_cdc_role(user, "cdc_member")


def require_cdc_director_onboarding(token: str = Depends(oauth2_scheme)):
    """Authenticate CDC directors for onboarding-only endpoints."""
    user = get_current_user(token)
    return _require_cdc_role(user, "cdc_director")


def require_hod(token: str = Depends(oauth2_scheme)):
    """HOD authentication - requires hod role"""
    user = get_current_user(token)

    if user.get("role") != "hod":
        raise HTTPException(403, "HOD access required")

    hod_user = None
    sub = user.get("sub")
    if sub:
        try:
            hod_user = users.find_one({"_id": ObjectId(sub), "role": "hod"})
        except Exception:
            hod_user = None

    if not hod_user:
        email = user.get("email")
        if email:
            hod_user = users.find_one({"email": email, "role": "hod"})

    if hod_user:
        if not user.get("sub"):
            user["sub"] = str(hod_user.get("_id"))

        department = user.get("department") or hod_user.get("department") or hod_user.get("branch")
        if isinstance(department, str):
            department = department.strip()
        user["department"] = department

    if not user.get("department"):
        raise HTTPException(403, "HOD department mapping missing. Contact administrator.")

    return user


def require_counselor(token: str = Depends(oauth2_scheme)):
    """Counselor authentication - requires counselor role from DB"""
    user = get_current_user(token)
    if user.get("role") != "counselor":
        raise HTTPException(403, "Counselor access required")
    return user


def require_onboarding_complete(token: str = Depends(oauth2_scheme)):
    """Require that a student has completed onboarding (approved + verified)."""
    user = get_current_user(token)

    if user.get("role") != "student":
        raise HTTPException(403, "Student access required")

    try:
        db_user = users.find_one({"email": user.get("email"), "role": "student"})
    except Exception:
        db_user = None

    if not db_user:
        raise HTTPException(404, "Student record not found")

    if db_user.get("isOnboardingComplete"):
        return user

    last_login_rej = db_user.get("lastLoginRejection")
    last_personal_rej = db_user.get("lastPersonalDataRejection")
    reason = None
    if last_login_rej and isinstance(last_login_rej, dict):
        reason = last_login_rej.get("rejectionReason")
    elif last_personal_rej and isinstance(last_personal_rej, dict):
        reason = last_personal_rej.get("rejectionReason")

    detail = "Onboarding incomplete. Contact your counselor for approval."
    if reason:
        detail = f"Onboarding blocked: {reason}"

    raise HTTPException(403, detail)


def require_parent(token: str = Depends(oauth2_scheme)):
    """Parent authentication - requires parent role and extracts childEmail"""
    user = get_current_user(token)
    if user.get("role") != "parent":
        raise HTTPException(403, "Parent access required")

    child_email = None
    parent_user = users.find_one({"email": user.get("email"), "role": "parent"})
    if parent_user:
        child_email = parent_user.get("childEmail")
    if isinstance(child_email, str):
        child_email = child_email.strip().lower()

    return {
        **user,
        "childEmail": child_email,
    }


def require_alumni(token: str = Depends(oauth2_scheme)):
    """Alumni authentication - requires alumni role"""
    user = get_current_user(token)
    if user.get("role") != "alumni":
        raise HTTPException(403, "Alumni access required")
    return user
