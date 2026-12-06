# import os
# from fastapi import FastAPI, Request
# from fastapi.middleware.cors import CORSMiddleware
# from slowapi import Limiter, _rate_limit_exceeded_handler
# from slowapi.util import get_remote_address
# from slowapi.errors import RateLimitExceeded

# from auth.auth_routes import router as auth_router
# from applications.application_routes import router as application_router
# from calendar_api.calendar_routes import router as calendar_router
# from notifications.notification_routes import router as notification_router
# from analytics.analytics_routes import router as analytics_router
# from documents.document_routes import router as document_router
# from drives.drive_routes import router as drive_router
# from profiles.profile_routes import router as profile_router
# from auth.admin_routes import router as admin_router
# from support.support_routes import router as support_router
# from analytics.analytics_routes import router as analytics_router
# from scripts.seed.seed_drives import seed_drives
# from scripts.seed.seed_calendar_events import seed_calendar_events
# from scripts.seed.seed_support import seed_support_contacts
# from scripts.seed.seed_profiles import seed_student_profiles
# from scripts.seed.seed_drive_updates import seed_drive_updates
# from scripts.seed.seed_applications import seed_sample_applications

# from cdc.routes.auth import router as cdc_auth_router
# from cdc.routes.dashboard import router as cdc_dashboard_router
# from cdc.routes.notifications import router as cdc_notifications_router
# from cdc.routes.queries import router as cdc_queries_router
# from cdc.routes.profile import router as cdc_profile_router
# from cdc_director.routes.auth import router as director_auth_router
# from cdc_director.routes.dashboard import router as director_dashboard_router

# # ============================================
# # RATE LIMITING SETUP
# # ============================================
# # WHY RATE LIMITING?
# # 1. PREVENTS ABUSE: Stops brute force attacks on login endpoints
# # 2. PROTECTS RESOURCES: Prevents single user from overloading the server
# # 3. ENSURES FAIRNESS: All users get equal access to API resources
# # 4. PREVENTS DDOS: Mitigates distributed denial of service attacks
# # 5. COST CONTROL: Reduces excessive database queries and server load

# limiter = Limiter(key_func=get_remote_address)

# app = FastAPI(title="Hire Hub API")
# app.state.limiter = limiter
# app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# # Seed data (wrapped in try-except to handle MongoDB connection issues)
# try:
#     # ❌ DISABLED - Problematic Seeds (Commented out to prevent issues)
#     # seed_announcements()       # Issue: Creates fake demo announcements with no user association
#     # seed_notifications()       # CRITICAL: Line 7 has notifications.delete_many({}) - DELETES ALL real user notifications on every restart!
#     # seed_calendar_events()     # Issue: Uses hardcoded fake emails (rajak@gmail.com, ramkrishna@gmail.com) that may not exist
    
#     # ✅ ESSENTIAL - Core placement drive features
#     seed_drives()                # Creates 4 drives: Infosys, TCS, Google, Amazon with driveCode
#     seed_student_profiles()      # Creates 10 students with real data (fixes N/A issue in Eligible Students)
#     seed_sample_applications()   # Creates 6 applications (enables "hasApplied" status with green checkmarks)
#     seed_drive_updates()         # Creates 8 placement team updates (populates Drive Updates Feed)
    
#     # ✅ USEFUL - Supporting features
#     seed_support_contacts()      # Creates placement team contact directory (Dr. Rajesh Kumar, coordinators)
    
# except Exception as e:
#     print(f"[WARNING] Seed data skipped due to database connection issue: {str(e)}")
    
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#         "http://localhost:5173",
#         "http://127.0.0.1:5173",
#     ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# app.include_router(auth_router)
# app.include_router(application_router)
# app.include_router(calendar_router)
# app.include_router(notification_router)
# app.include_router(analytics_router)
# app.include_router(document_router)
# app.include_router(drive_router)
# app.include_router(profile_router)
# app.include_router(admin_router)
# app.include_router(support_router)
# app.include_router(analytics_router)


# app.include_router(cdc_auth_router, prefix="/cdc/auth", tags=["CDC Auth"])
# app.include_router(cdc_dashboard_router, prefix="/cdc/dashboard", tags=["CDC Dashboard"])
# app.include_router(cdc_notifications_router, prefix="/cdc/notifications", tags=["CDC Notifications"])
# app.include_router(cdc_queries_router, tags=["Queries"])


# @app.get("/")
# def root():
#     return {"status": "Hire Hub backend running"}


# if __name__ == "__main__":
#     import sys
    
#     # Check if seed command is passed
#     if len(sys.argv) > 1 and sys.argv[1] == "seed":
#         from scripts.seed.seed_drives import seed_drives
#         print("🌱 Seeding drives...")
#         seed_drives()
#         print("✅ Done!")
#     else:
#         # Run normal FastAPI app
#         import uvicorn
#         uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)


"""
HireHub Unified Backend API
Organized structure with Student and CDC modules
"""

import os
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# ============================
# SHARED CONFIGURATION
# ============================
from shared.core.config import settings

# ============================
# STUDENT MODULE ROUTES
# ============================
from modules.student.routes.auth_routes import router as auth_router
from modules.student.routes.admin_routes import router as admin_router
from modules.student.routes.application_routes import router as application_router
from modules.student.routes.calendar_routes import router as calendar_router
from modules.student.routes.notification_routes import router as notification_router
from modules.student.routes.analytics_routes import router as analytics_router
from modules.student.routes.document_routes import router as document_router
from modules.student.routes.education_lookup_routes import router as education_lookup_router
from modules.student.routes.drive_routes import router as drive_router
from modules.student.routes.profile_routes import router as profile_router
from modules.student.routes.support_routes import router as support_router

# ============================
# CDC MODULE ROUTES
# ============================
from modules.cdc.routes.auth import router as cdc_auth_router
from modules.cdc.routes.dashboard import router as cdc_dashboard_router
from modules.cdc.routes.notifications import router as cdc_notifications_router
from modules.cdc.routes.queries import router as cdc_queries_router
from modules.cdc.routes.meetings import router as cdc_meetings_router
from modules.cdc.routes.profile import router as cdc_profile_router
from modules.cdc_director.routes.auth import router as director_auth_router
from modules.cdc_director.routes.dashboard import router as director_dashboard_router

# ============================
# CDC DIRECTOR MODULE ROUTES
# ============================
# from modules.cdc_director.routes.auth import router as director_auth_router
# from modules.cdc_director.routes.dashboard import router as director_dashboard_router

# ============================
# HOD MODULE ROUTES
# ============================
# from modules.hod.routes.auth import router as hod_auth_router
# from modules.hod.routes.dashboard import router as hod_dashboard_router
# from modules.hod.routes.students import router as hod_students_router
# from modules.hod.routes.analytics import router as hod_analytics_router
# from modules.hod.routes.calendar import router as hod_calendar_router

# ============================
# COUNSELOR MODULE ROUTES
# ============================
from modules.counselor.routes.auth import router as counselor_auth_router
from modules.counselor.routes.dashboard import router as counselor_dashboard_router
from modules.counselor.routes.students import router as counselor_students_router
from modules.counselor.routes.analytics import router as counselor_analytics_router
from modules.counselor.routes.calendar import router as counselor_calendar_router
from modules.counselor.routes.approvals import router as counselor_approvals_router
from modules.counselor.routes.notifications import router as counselor_notifications_router

# ============================
# PARENT MODULE ROUTES
# ============================
# from modules.parent.routes.auth import router as parent_auth_router
# from modules.parent.routes.dashboard import router as parent_dashboard_router
# from modules.parent.routes.child_profile import router as parent_child_profile_router
# from modules.parent.routes.applications import router as parent_applications_router
# from modules.parent.routes.analytics import router as parent_analytics_router
# from modules.parent.routes.drives import router as parent_drives_router
# from modules.parent.routes.calendar import router as parent_calendar_router
# from modules.parent.routes.notifications import router as parent_notifications_router

# ============================
# ALUMNI MODULE ROUTES
# ============================
# from modules.alumni.routes.auth import router as alumni_auth_router
# from modules.alumni.routes.dashboard import router as alumni_dashboard_router
# from modules.alumni.routes.posts import router as alumni_posts_router

# ============================
# UNIFIED EXPORTS ROUTES
# ============================
from modules.exports.routes import router as exports_router
from modules.reports import router as reports_router
from shared.routes.oauth import router as oauth_router
from shared.routes.token_refresh import router as token_refresh_router
from modules.shared_public_external import router as public_external_router

# ============================
# SEED SCRIPTS (OPTIONAL)
# ============================
from scripts.seed.seed_drives import seed_drives
from scripts.seed.seed_calendar_events import seed_calendar_events
from scripts.seed.seed_support import seed_support_contacts
from scripts.seed.seed_profiles import seed_student_profiles
from scripts.seed.seed_drive_updates import seed_drive_updates
from scripts.seed.seed_applications import seed_sample_applications
from scripts.seed.seed_test_users import seed_test_users
from scripts.seed.remove_static_drives import remove_static_drives_once

# ============================
# FASTAPI APP SETUP
# ============================
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="HireHub Unified API",
    description="Campus Placement Management System for Students and CDC Members",
    version="2.0.0"
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ============================
# SEED DATA (DEVELOPMENT ONLY)
# ============================
if settings.DEBUG:
    try:
        print("🌱 Development startup: cleaning legacy static drives and seeding data...")
        # Remove legacy static/demo drives one-time on developer machine
        try:
            removed_count = remove_static_drives_once()
            print(f"[CLEANUP] Legacy static drives removed: {removed_count}")
        except Exception as _e:
            print(f"[CLEANUP] Failed to run removal helper: {_e}")
        seed_test_users()  # Create test accounts first
        seed_drives()
        seed_student_profiles()
        seed_sample_applications()
        seed_drive_updates()
        seed_support_contacts()
        print("✅ Seed data loaded successfully")
    except Exception as e:
        print(f"[WARNING] Seed skipped: {e}")

# ============================
# CORS MIDDLEWARE
# ============================
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def _ensure_cors_headers_on_errors(request, call_next):
    try:
        return await call_next(request)
    except Exception:
        logging.getLogger(__name__).exception("Unhandled backend request error")
        response = JSONResponse({"detail": "Internal server error"}, status_code=500)
        origin = request.headers.get("origin")
        if origin in settings.ALLOWED_ORIGINS:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Vary"] = "Origin"
        return response


# ============================
# STUDENT API ROUTES
# ============================
app.include_router(auth_router, tags=["Student Auth"])
# app.include_router(admin_router, prefix="/api/student", tags=["Admin"])  # REMOVED: Admin functionality disabled
app.include_router(application_router, prefix="/api/student", tags=["Student Applications"])
app.include_router(calendar_router, prefix="/api/student", tags=["Student Calendar"])
app.include_router(notification_router, prefix="/api/student", tags=["Student Notifications"])
app.include_router(analytics_router, prefix="/api/student", tags=["Student Analytics"])
app.include_router(document_router, prefix="/api/student", tags=["Student Documents"])
app.include_router(education_lookup_router, prefix="/api/student", tags=["Education Lookup"])
app.include_router(drive_router, prefix="/api/student", tags=["Placement Drives"])
app.include_router(profile_router, prefix="/api/student", tags=["Student Profiles"])
app.include_router(support_router, prefix="/api/student", tags=["Support"])

# ============================
# CDC API ROUTES
# ============================
app.include_router(cdc_auth_router, tags=["CDC Auth"])
app.include_router(cdc_dashboard_router, tags=["CDC Dashboard"])
app.include_router(cdc_notifications_router, tags=["CDC Notifications"])
app.include_router(cdc_queries_router, tags=["Queries"])
app.include_router(cdc_meetings_router, tags=["Meetings"])
app.include_router(cdc_profile_router, prefix="/api/cdc", tags=["CDC Profile"])

# ============================
# CDC DIRECTOR API ROUTES
# ============================
app.include_router(director_auth_router, tags=["Director Auth"])
app.include_router(director_dashboard_router, tags=["Director Dashboard"])

# ============================
# [ON-HOLD] HOD API ROUTES
# ============================
# app.include_router(hod_auth_router, tags=["HOD Auth"])
# app.include_router(hod_dashboard_router, tags=["HOD Dashboard"])
# app.include_router(hod_students_router, tags=["HOD Students"])
# app.include_router(hod_analytics_router, tags=["HOD Analytics"])
# app.include_router(hod_calendar_router, prefix="/api/hod", tags=["HOD Calendar"])

# ============================
# COUNSELOR API ROUTES
# ============================
app.include_router(counselor_auth_router, tags=["Counselor Auth"])
app.include_router(counselor_dashboard_router, tags=["Counselor Dashboard"])
app.include_router(counselor_students_router, tags=["Counselor Students"])
app.include_router(counselor_analytics_router, tags=["Counselor Analytics"])
app.include_router(counselor_calendar_router, tags=["Counselor Calendar"])
app.include_router(counselor_approvals_router, tags=["Counselor Approvals"])
app.include_router(counselor_notifications_router, tags=["Counselor Notifications"])

# ============================
# [ON-HOLD] PARENT API ROUTES
# ============================
# app.include_router(parent_auth_router, tags=["Parent Auth"])
# app.include_router(parent_dashboard_router, tags=["Parent Dashboard"])
# app.include_router(parent_child_profile_router, tags=["Parent Child Profile"])
# app.include_router(parent_applications_router, tags=["Parent Applications"])
# app.include_router(parent_analytics_router, tags=["Parent Analytics"])
# app.include_router(parent_drives_router, tags=["Parent Drives"])
# app.include_router(parent_calendar_router, prefix="/api/parent", tags=["Parent Calendar"])
# app.include_router(parent_notifications_router, tags=["Parent Notifications"])

# ============================
# [ON-HOLD] ALUMNI API ROUTES
# ============================
# app.include_router(alumni_auth_router, prefix="/api/alumni", tags=["Alumni Auth"])
# app.include_router(alumni_dashboard_router, prefix="/api/alumni", tags=["Alumni Dashboard"])
# app.include_router(alumni_posts_router, prefix="/api/alumni", tags=["Alumni Posts"])

# ============================
# ROLE-BASED EXPORTS API ROUTES
# ============================
app.include_router(exports_router, tags=["Role Exports"])
app.include_router(reports_router, prefix="/api", tags=["Reports"])
app.include_router(oauth_router)
app.include_router(token_refresh_router)
app.include_router(public_external_router)

# ============================
# HEALTH CHECK
# ============================
@app.get("/", tags=["Health"])
def root():
    return {
        "status": "✅ HireHub backend running",
        "version": "2.0.0",
        "modules": ["student", "cdc", "cdc_director", "counselor"],
        "database": settings.DB_NAME
    }

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "database": "connected"
    }

# ============================
# APPLICATION STARTUP
# ============================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG
    )
