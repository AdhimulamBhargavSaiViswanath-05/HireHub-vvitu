"""
Unified Configuration for HireHub
Supports both Student and CDC modules
"""

from pathlib import Path
from pydantic_settings import BaseSettings
from typing import List, Optional


PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # ========================================
    # DATABASE CONFIGURATION (UNIFIED)
    # ========================================
    MONGO_URL: str = "mongodb://localhost:27017"
    DB_NAME: str = "hirehub_unified_db"  # Single unified database
    
    # ========================================
    # JWT/AUTHENTICATION (UNIFIED)
    # ========================================
    # Local/dev may use the default. Production MUST set a strong SECRET_KEY
    # and ENVIRONMENT=production (or REQUIRE_STRONG_SECRETS=true).
    SECRET_KEY: str = "SUPER_SECRET_KEY_CHANGE_ME"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours (silent refresh before expiry)
    ENVIRONMENT: str = "development"
    REQUIRE_STRONG_SECRETS: bool = False
    DEBUG: bool = True

    # ========================================
    # SERVER CONFIGURATION
    # ========================================
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    API_PUBLIC_URL: str = "http://localhost:8000"
    FRONTEND_APP_URL: str = "http://localhost:5173"
    GITHUB_PAGES_ORIGIN: Optional[str] = "https://adhimulambhargsaiviswanath-05.github.io"

    # ========================================
    # OAUTH CONFIGURATION
    # ========================================
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_AUTH_URL: str = "https://accounts.google.com/o/oauth2/v2/auth"
    GOOGLE_TOKEN_URL: str = "https://oauth2.googleapis.com/token"
    GOOGLE_USERINFO_URL: str = "https://www.googleapis.com/oauth2/v3/userinfo"

    MICROSOFT_TENANT_ID: Optional[str] = None
    # Use "common" for multi-tenant apps if needed.
    MICROSOFT_CLIENT_ID: Optional[str] = None
    MICROSOFT_CLIENT_SECRET: Optional[str] = None
    MICROSOFT_AUTH_URL_TEMPLATE: str = "https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/authorize"
    MICROSOFT_TOKEN_URL_TEMPLATE: str = "https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token"
    MICROSOFT_USERINFO_URL: str = "https://graph.microsoft.com/oidc/userinfo"

    # ========================================
    # ONBOARDING CONTRACT CONFIGURATION
    # ========================================
    STUDENT_ONBOARDING_REQUIRE_OAUTH_ONLY: bool = True
    COUNSELOR_ONBOARDING_REQUIRE_OAUTH_ONLY: bool = True
    CDC_ONBOARDING_REQUIRE_GOOGLE_ONLY: bool = True
    CDC_ONBOARDING_PASSKEY: str = "placement@vvit"
    CDC_ONBOARDING_TEAM_NAME: str = "Placement Team"
    COUNSELOR_BRANCH_PASSKEYS_JSON: str = '{"CSM":"HIREHUBCSM2026"}'
    VVIT_COLLEGE_CODE_MAP_JSON: str = '{"BQ":"VVIT"}'
    VVIT_STUDENT_TYPE_MAP_JSON: str = '{"1A":"regular","5A":"lateral"}'
    VVIT_BRANCH_CODE_MAP_JSON: str = '{"01":{"programCode":"CIV","branchName":"Civil Engineering"},"02":{"programCode":"EEE","branchName":"Electrical and Electronics Engineering"},"03":{"programCode":"MEC","branchName":"Mechanical Engineering"},"04":{"programCode":"ECE","branchName":"Electronics and Communication Engineering"},"05":{"programCode":"CSE","branchName":"Computer Science and Engineering"},"12":{"programCode":"INF","branchName":"Information Technology"},"42":{"programCode":"CSM","branchName":"CSE (Artificial Intelligence & Machine Learning)"},"43":{"programCode":"CAI","branchName":"CSE (Artificial Intelligence)"},"44":{"programCode":"CAD","branchName":"CSE (AI & Data Science)"},"45":{"programCode":"CIC","branchName":"CSE (IoT & Cybersecurity including Blockchain)"},"49":{"programCode":"CSO","branchName":"CSE (Internet of Things)"}}'
    
    # ========================================
    # CORS CONFIGURATION
    # ========================================
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:9080",
        "http://127.0.0.1:9080",
        "http://localhost:9020",
        "http://127.0.0.1:9020",
        "https://hirehub.aihub-vvitu.social",
        "http://hirehub.aihub-vvitu.social",
        "https://adhimulambhargavsaiviswanath-05.github.io",
    ]
    
    # ========================================
    # EMAIL CONFIGURATION (OPTIONAL)
    # ========================================
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None

    # ========================================
    # EDUCATION LOOKUP CONFIGURATION
    # ========================================
    EDUCATION_LOOKUP_PROVIDER: str = "official_or_public_live"
    EDUCATION_LOOKUP_API_URL: Optional[str] = None
    EDUCATION_LOOKUP_REQUIRE_OFFICIAL_ONLY: bool = False
    DATA_GOV_API_KEY: Optional[str] = None
    DATA_GOV_SCHOOL_RESOURCE_ID: Optional[str] = None
    DATA_GOV_COLLEGE_RESOURCE_ID: Optional[str] = None
    
    class Config:
        env_file = str(PROJECT_ROOT / ".env")
        case_sensitive = True
        extra = "ignore"


# Create settings instance
settings = Settings()

if settings.GITHUB_PAGES_ORIGIN:
    github_origin = settings.GITHUB_PAGES_ORIGIN.rstrip("/")
    if github_origin not in settings.ALLOWED_ORIGINS:
        settings.ALLOWED_ORIGINS.append(github_origin)

_WEAK_SECRETS = {
    "SUPER_SECRET_KEY_CHANGE_ME",
    "secret",
    "changeme",
    "hirehub",
}
_WEAK_PASSKEYS = {"placement@vvit", "HIREHUBCSM2026"}


def _assert_production_secrets() -> None:
    env = str(settings.ENVIRONMENT or "").strip().lower()
    force = bool(settings.REQUIRE_STRONG_SECRETS)
    if env not in {"production", "prod"} and not force:
        return
    if settings.SECRET_KEY in _WEAK_SECRETS or len(settings.SECRET_KEY or "") < 32:
        raise RuntimeError(
            "Refusing to start: set a strong SECRET_KEY (>=32 chars) for production "
            "(ENVIRONMENT=production or REQUIRE_STRONG_SECRETS=true)."
        )
    if settings.CDC_ONBOARDING_PASSKEY in _WEAK_PASSKEYS:
        raise RuntimeError(
            "Refusing to start: set CDC_ONBOARDING_PASSKEY to a non-default value in production."
        )
    # Counselor passkeys JSON must not be only the known demo key
    if "HIREHUBCSM2026" in (settings.COUNSELOR_BRANCH_PASSKEYS_JSON or ""):
        raise RuntimeError(
            "Refusing to start: replace default COUNSELOR_BRANCH_PASSKEYS_JSON values in production."
        )
    if settings.DEBUG:
        raise RuntimeError("Refusing to start: DEBUG must be false in production.")


_assert_production_secrets()

# Export commonly used settings
SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.ALGORITHM
ACCESS_TOKEN_EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES
MONGO_URL = settings.MONGO_URL
DB_NAME = settings.DB_NAME

API_PUBLIC_URL = settings.API_PUBLIC_URL
FRONTEND_APP_URL = settings.FRONTEND_APP_URL

GOOGLE_CLIENT_ID = settings.GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET = settings.GOOGLE_CLIENT_SECRET
GOOGLE_AUTH_URL = settings.GOOGLE_AUTH_URL
GOOGLE_TOKEN_URL = settings.GOOGLE_TOKEN_URL
GOOGLE_USERINFO_URL = settings.GOOGLE_USERINFO_URL

MICROSOFT_TENANT_ID = settings.MICROSOFT_TENANT_ID
MICROSOFT_CLIENT_ID = settings.MICROSOFT_CLIENT_ID
MICROSOFT_CLIENT_SECRET = settings.MICROSOFT_CLIENT_SECRET
MICROSOFT_AUTH_URL_TEMPLATE = settings.MICROSOFT_AUTH_URL_TEMPLATE
MICROSOFT_TOKEN_URL_TEMPLATE = settings.MICROSOFT_TOKEN_URL_TEMPLATE
MICROSOFT_USERINFO_URL = settings.MICROSOFT_USERINFO_URL

STUDENT_ONBOARDING_REQUIRE_OAUTH_ONLY = settings.STUDENT_ONBOARDING_REQUIRE_OAUTH_ONLY
COUNSELOR_ONBOARDING_REQUIRE_OAUTH_ONLY = settings.COUNSELOR_ONBOARDING_REQUIRE_OAUTH_ONLY
CDC_ONBOARDING_REQUIRE_GOOGLE_ONLY = settings.CDC_ONBOARDING_REQUIRE_GOOGLE_ONLY
CDC_ONBOARDING_PASSKEY = settings.CDC_ONBOARDING_PASSKEY
CDC_ONBOARDING_TEAM_NAME = settings.CDC_ONBOARDING_TEAM_NAME
COUNSELOR_BRANCH_PASSKEYS_JSON = settings.COUNSELOR_BRANCH_PASSKEYS_JSON
VVIT_COLLEGE_CODE_MAP_JSON = settings.VVIT_COLLEGE_CODE_MAP_JSON
VVIT_STUDENT_TYPE_MAP_JSON = settings.VVIT_STUDENT_TYPE_MAP_JSON
VVIT_BRANCH_CODE_MAP_JSON = settings.VVIT_BRANCH_CODE_MAP_JSON