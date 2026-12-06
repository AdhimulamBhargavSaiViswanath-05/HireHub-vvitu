from fastapi import APIRouter, Depends, HTTPException, status
from ..models.cdc_member import CDCMemberLogin, CDCMemberCreate, CDCMemberResponse, Token
from shared.middleware.auth import require_cdc_member, require_cdc_member_onboarding
from shared.core.database import users, cdc_members
from shared.core.config import SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES
from shared.core.onboarding_contract import (
    CDC_ONBOARDING_STATUS,
    ONBOARDING_AUTH_POLICY,
    get_cdc_onboarding_passkey,
    get_cdc_onboarding_team_name,
)
from bson import ObjectId
from datetime import datetime, timedelta
from jose import jwt
import bcrypt

router = APIRouter(prefix="/api/cdc/auth", tags=["CDC Authentication"])


# ------------------------
# PASSWORD HELPERS (Unified with Student Auth)
# ------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    ).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(
        password.encode("utf-8"),
        hashed.encode("utf-8")
    )


# ------------------------
# JWT (Unified Token Format)
# ------------------------
def create_access_token(data: dict):
    """Create JWT access token - ensures unique token each time"""
    now = datetime.utcnow()
    expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = data.copy()
    payload.update({
        "exp": expire,
        "iat": now,  # Issued at - ensures uniqueness
        "jti": str(ObjectId())  # JWT ID - unique token identifier
    })
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/login", response_model=Token)
def login(credentials: CDCMemberLogin):
    """
    ✅ UNIFIED LOGIN - CDC Members
    Matches student auth format for consistency
    """
    if ONBOARDING_AUTH_POLICY.get("cdcRequireGoogleOnly"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CDS Member login must use Google OAuth. Password login is disabled.",
        )

    # Find CDC member in unified users collection
    user = users.find_one({
        "email": credentials.email,
        "role": "cdc_member"
    })
    
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    # ✅ Create access token with UNIFIED FORMAT (matches student auth)
    access_token = create_access_token({
        "email": user["email"],
        "role": "cdc_member",
        "name": user.get("firstName", "") + " " + user.get("lastName", "")
    })
    
    # Prepare user response
    user_response = CDCMemberResponse(
        id=str(user["_id"]),
        firstName=user.get("firstName", ""),
        lastName=user.get("lastName", ""),
        name=user.get("name", user.get("firstName", "") + " " + user.get("lastName", "")),
        email=user["email"],
        role="cdc_member",
        department=user.get("department"),
        designation=user.get("designation"),
        phone=user.get("phone"),
        profilePicture=user.get("profilePicture"),
        onboardingStatus=user.get("onboardingStatus", CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"]),
        isOnboardingComplete=bool(user.get("isOnboardingComplete", False)),
        isActive=bool(user.get("isActive", False)),
        createdAt=user.get("createdAt", datetime.utcnow())
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )


@router.post("/register", response_model=CDCMemberResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: CDCMemberCreate):
    """
    Register new CDC member
    ✅ Stores in unified users collection with role="cdc_member"
    """
    if ONBOARDING_AUTH_POLICY.get("cdcRequireGoogleOnly"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CDS Member onboarding must use Google OAuth. Manual signup is disabled.",
        )

    # Check if email already exists
    existing_user = users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Hash password using unified method
    hashed_password = hash_password(user_data.password)

    # Compute full name from firstName and lastName
    full_name = f"{user_data.firstName} {user_data.lastName}"

    # ✅ Create user document in UNIFIED format
    user_doc = {
        "firstName": user_data.firstName,
        "lastName": user_data.lastName,
        "name": full_name,
        "email": user_data.email,
        "password": hashed_password,
        "phone": user_data.phone,
        "department": user_data.department,
        "designation": user_data.designation,
        "role": "cdc_member",  # ✅ Role identifier
        "rollNumber": None,
        "branch": user_data.department,
        "createdAt": datetime.utcnow()
    }

    # Insert into unified users collection
    result = users.insert_one(user_doc)

    # Return created user
    return CDCMemberResponse(
        id=str(result.inserted_id),
        firstName=user_data.firstName,
        lastName=user_data.lastName,
        name=full_name,
        email=user_data.email,
        role="cdc_member",
        department=user_data.department,
        designation=user_data.designation,
        phone=user_data.phone,
        createdAt=user_doc["createdAt"]
    )


@router.get("/me", response_model=CDCMemberResponse)
def get_current_user_info(current_user: dict = Depends(require_cdc_member)):
    """
    Get current authenticated user's information
    Protected route - requires valid JWT token
    """
    # Fetch full user data from unified users collection
    user = users.find_one({
        "email": current_user["email"],
        "role": "cdc_member"
    })
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return CDCMemberResponse(
        id=str(user["_id"]),
        firstName=user.get("firstName", ""),
        lastName=user.get("lastName", ""),
        name=user.get("name", user.get("firstName", "") + " " + user.get("lastName", "")),
        email=user["email"],
        role="cdc_member",
        department=user.get("department"),
        designation=user.get("designation"),
        phone=user.get("phone"),
        profilePicture=user.get("profilePicture"),
        onboardingStatus=user.get("onboardingStatus", CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"]),
        isOnboardingComplete=bool(user.get("isOnboardingComplete", False)),
        isActive=bool(user.get("isActive", False)),
        createdAt=user.get("createdAt", datetime.utcnow())
    )


@router.post("/refresh")
def refresh_token(current_user: dict = Depends(require_cdc_member)):
    """
    Refresh JWT token
    Returns new token with extended expiry
    ✅ Uses unified token format
    """
    # Create new token with unified payload format
    access_token = create_access_token({
        "email": current_user["email"],
        "role": "cdc_member",
        "name": current_user.get("name")
    })
    
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


@router.get("/onboarding/status")
def get_onboarding_status(current_user: dict = Depends(require_cdc_member_onboarding)):
    user = users.find_one({"email": current_user.get("email"), "role": "cdc_member"})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "success": True,
        "email": user.get("email"),
        "name": user.get("name"),
        "title": user.get("title"),
        "designation": user.get("designation"),
        "department": user.get("department"),
        "phone": user.get("phone"),
        "profilePicture": user.get("profilePicture"),
        "onboardingStatus": user.get("onboardingStatus", CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"]),
        "isOnboardingComplete": bool(user.get("isOnboardingComplete", False)),
        "isActive": bool(user.get("isActive", False)),
    }


@router.post("/onboarding/resolve-passkey")
def resolve_passkey(data: dict, current_user: dict = Depends(require_cdc_member_onboarding)):
    passkey = str(data.get("passkey") or "").strip()
    if passkey != get_cdc_onboarding_passkey():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid onboarding passkey")

    return {
        "success": True,
        "team": get_cdc_onboarding_team_name(),
    }


@router.post("/onboarding/complete")
def complete_onboarding(data: dict, current_user: dict = Depends(require_cdc_member_onboarding)):
    passkey = str(data.get("passkey") or "").strip()
    if passkey != get_cdc_onboarding_passkey():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid onboarding passkey")

    now = datetime.utcnow()

    def _strip_title_prefix(name: str) -> str:
        if not name: return ''
        import re
        return re.sub(r'^(?:\s*(?:mr|mrs|ms|dr|prof)\.?\s+)+', '', name.strip(), flags=re.IGNORECASE)

    raw_name = str(data.get("name") or current_user.get("name") or "").strip()
    cleaned_name = _strip_title_prefix(raw_name)

    updates = {
        "name": cleaned_name,
        "title": str(data.get("title") or "").strip(),
        "designation": str(data.get("designation") or "").strip(),
        "phone": str(data.get("phone") or "").strip(),
        "department": get_cdc_onboarding_team_name(),
        "onboardingStatus": CDC_ONBOARDING_STATUS["ACTIVE"],
        "isOnboardingComplete": True,
        "isActive": True,
        "updatedAt": now,
        "onboardingCompletedAt": now,
    }
    if data.get("profilePicture"):
        updates["profilePicture"] = data.get("profilePicture")

    users.update_one({"email": current_user.get("email"), "role": "cdc_member"}, {"$set": updates})
    updated = users.find_one({"email": current_user.get("email"), "role": "cdc_member"})

    return {
        "success": True,
        "message": "CDC member onboarding completed",
        "user": {
            "email": updated.get("email"),
            "name": updated.get("name"),
            "title": updated.get("title"),
            "designation": updated.get("designation"),
            "phone": updated.get("phone"),
            "department": updated.get("department"),
            "profilePicture": updated.get("profilePicture"),
            "onboardingStatus": updated.get("onboardingStatus"),
            "isOnboardingComplete": updated.get("isOnboardingComplete"),
            "isActive": updated.get("isActive"),
        }
    }


@router.get("/members")
def list_cdc_members(current_user: dict = Depends(require_cdc_member)):
    """
    List CDC placement team members (cdc_member and cdc_director) for the shared placement team.
    Returns a compact list suitable for populating frontend dropdowns.
    """
    team_name = get_cdc_onboarding_team_name()

    query = {
        "role": {"$in": ["cdc_member", "cdc_director"]},
        "department": team_name
    }

    cursor = users.find(query)
    members = []
    for u in cursor:
        members.append({
            "id": str(u.get("_id")),
            "name": u.get("name") or f"{u.get('firstName','')} {u.get('lastName','')}",
            "email": u.get("email"),
            "phone": u.get("phone"),
            "designation": u.get("designation"),
            "profilePicture": u.get("profilePicture"),
            "role": u.get("role"),
            "department": u.get("department"),
            "title": u.get("title")
        })

    return {"success": True, "members": members}
