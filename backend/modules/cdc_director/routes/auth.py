from fastapi import APIRouter, Depends, HTTPException, status
from ..models.director import DirectorLogin, DirectorCreate, DirectorResponse, Token
from shared.middleware.auth import require_cdc_director, require_cdc_director_onboarding
from shared.core.database import users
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

router = APIRouter(prefix="/api/director/auth", tags=["Director Authentication"])


# ------------------------
# PASSWORD HELPERS
# ------------------------
def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    return bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    ).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return bcrypt.checkpw(
        password.encode("utf-8"),
        hashed.encode("utf-8")
    )


# ------------------------
# JWT TOKEN CREATION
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
    print(f"[DEBUG] Creating token for {data.get('email')} with role {data.get('role')} at {now}")
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/login", response_model=Token)
def login(credentials: DirectorLogin):
    """
    ✅ CDC Director Login
    
    Returns JWT token with director profile
    """
    if ONBOARDING_AUTH_POLICY.get("cdcRequireGoogleOnly"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CDS Director login must use Google OAuth. Password login is disabled.",
        )

    # Find director by email in users collection
    user = users.find_one({"email": credentials.email, "role": "cdc_director"})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Create JWT token
    token = create_access_token({
        "sub": str(user["_id"]),
        "email": user["email"],
        "role": "cdc_director"
    })
    
    # Prepare director response
    director_response = DirectorResponse(
        id=str(user["_id"]),
        name=user["name"],
        email=user["email"],
        role="cdc_director",
        department=user.get("department", "Career Development Cell"),
        phone=user.get("phone"),
        profilePicture=user.get("profilePicture"),
        onboardingStatus=user.get("onboardingStatus", CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"]),
        isOnboardingComplete=bool(user.get("isOnboardingComplete", False)),
        isActive=bool(user.get("isActive", False)),
        createdAt=user.get("createdAt", datetime.utcnow())
    )
    
    return Token(
        access_token=token,
        token_type="bearer",
        user=director_response
    )


@router.post("/signup", response_model=Token, status_code=status.HTTP_201_CREATED)
def signup(director_data: DirectorCreate):
    """
    ✅ CDC Director Registration

    Creates new director account and returns JWT token
    """
    if ONBOARDING_AUTH_POLICY.get("cdcRequireGoogleOnly"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CDS Director onboarding must use Google OAuth. Manual signup is disabled.",
        )

    # Check if director already exists
    existing_user = users.find_one({"email": director_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Director with this email already exists"
        )

    # Hash password
    hashed_password = hash_password(director_data.password)

    # Compute full name from firstName and lastName
    full_name = f"{director_data.firstName} {director_data.lastName}"

    # Create director document
    director_doc = {
        "firstName": director_data.firstName,
        "lastName": director_data.lastName,
        "name": full_name,
        "email": director_data.email,
        "password": hashed_password,
        "role": "cdc_director",
        "department": director_data.department,
        "phone": director_data.phone,
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
        "onboardingStatus": CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"],
        "isOnboardingComplete": False,
        "isActive": False,
    }

    # Insert into users collection
    result = users.insert_one(director_doc)
    director_id = str(result.inserted_id)

    # Create JWT token
    token = create_access_token({
        "sub": director_id,
        "email": director_data.email,
        "role": "cdc_director"
    })

    # Prepare director response
    director_response = DirectorResponse(
        id=director_id,
        name=full_name,
        email=director_data.email,
        role="cdc_director",
        department=director_data.department,
        phone=director_data.phone,
        profilePicture=None,
        onboardingStatus=CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"],
        isOnboardingComplete=False,
        isActive=False,
        createdAt=director_doc["createdAt"]
    )

    return Token(
        access_token=token,
        token_type="bearer",
        user=director_response
    )


@router.get("/me", response_model=DirectorResponse)
def get_current_director(current_user: dict = Depends(require_cdc_director)):
    """
    ✅ Get Current Director Profile
    
    Protected route - requires authentication
    Returns current director's profile information
    """
    director = users.find_one({"_id": ObjectId(current_user["sub"])})
    
    if not director:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Director not found"
        )

    team_members_count = users.count_documents({
        "role": {"$in": ["cdc_member", "cdc_director"]},
        "department": director.get("department", get_cdc_onboarding_team_name()),
    })
    
    return DirectorResponse(
        id=str(director["_id"]),
        name=director["name"],
        email=director["email"],
        role="cdc_director",
        department=director.get("department", "Career Development Cell"),
        phone=director.get("phone"),
        profilePicture=director.get("profilePicture"),
        onboardingStatus=director.get("onboardingStatus", CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"]),
        isOnboardingComplete=bool(director.get("isOnboardingComplete", False)),
        isActive=bool(director.get("isActive", False)),
        teamMembersCount=team_members_count,
        createdAt=director.get("createdAt", datetime.utcnow())
    )


@router.post("/logout")
def logout(current_user: dict = Depends(require_cdc_director)):
    """
    ✅ Logout Director
    
    Protected route - requires authentication
    Client should delete token from local storage
    """
    return {
        "success": True,
        "message": "Logged out successfully"
    }


@router.get("/onboarding/status")
def get_onboarding_status(current_user: dict = Depends(require_cdc_director_onboarding)):
    director = users.find_one({"email": current_user.get("email"), "role": "cdc_director"})
    if not director:
        raise HTTPException(status_code=404, detail="Director not found")

    team_members_count = users.count_documents({
        "role": {"$in": ["cdc_member", "cdc_director"]},
        "department": director.get("department", get_cdc_onboarding_team_name()),
    })

    return {
        "success": True,
        "email": director.get("email"),
        "name": director.get("name"),
        "title": director.get("title"),
        "designation": director.get("designation"),
        "department": director.get("department"),
        "phone": director.get("phone"),
        "profilePicture": director.get("profilePicture"),
        "onboardingStatus": director.get("onboardingStatus", CDC_ONBOARDING_STATUS["PENDING_PASSKEY_CONFIRMATION"]),
        "isOnboardingComplete": bool(director.get("isOnboardingComplete", False)),
        "isActive": bool(director.get("isActive", False)),
        "teamMembersCount": team_members_count,
    }


@router.post("/onboarding/resolve-passkey")
def resolve_passkey(data: dict, current_user: dict = Depends(require_cdc_director_onboarding)):
    passkey = str(data.get("passkey") or "").strip()
    if passkey != get_cdc_onboarding_passkey():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid onboarding passkey")

    return {
        "success": True,
        "team": get_cdc_onboarding_team_name(),
    }


@router.post("/onboarding/complete")
def complete_onboarding(data: dict, current_user: dict = Depends(require_cdc_director_onboarding)):
    passkey = str(data.get("passkey") or "").strip()
    if passkey != get_cdc_onboarding_passkey():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid onboarding passkey")

    now = datetime.utcnow()
    updates = {
        "name": str(data.get("name") or current_user.get("name") or "").strip(),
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

    users.update_one({"email": current_user.get("email"), "role": "cdc_director"}, {"$set": updates})
    updated = users.find_one({"email": current_user.get("email"), "role": "cdc_director"})

    return {
        "success": True,
        "message": "CDC director onboarding completed",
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
