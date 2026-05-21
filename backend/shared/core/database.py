"""
Unified Database Connection for HireHub
Supports both Student and CDC modules with a single MongoDB connection
"""

from pymongo import MongoClient
from gridfs import GridFS
from shared.core.config import MONGO_URL, DB_NAME


# ========================================
# MONGO CLIENT (SYNCHRONOUS)
# ========================================
client = MongoClient(
    MONGO_URL,
    serverSelectionTimeoutMS=5000,
    connectTimeoutMS=5000,
    retryWrites=True,
    tz_aware=True
)

# Test connection
try:
    client.admin.command("ping")
    print(f"[SUCCESS] MongoDB connected successfully to {DB_NAME}")
except Exception as e:
    print(f"[WARNING] MongoDB connection failed: {str(e)}")
    print("[INFO] Backend will start but database features won't work until MongoDB is running")


# ========================================
# DATABASE INSTANCE
# ========================================
db = client[DB_NAME]


# ========================================
# GRIDFS (FILE STORAGE)
# ========================================
fs = GridFS(db)


# ========================================
# STUDENT MODULE COLLECTIONS
# ========================================
users = db.users
profiles = db.profiles
drives = db.drives
applications = db.applications
documents = db.documents
notifications = db.notifications
calendar_events = db.calendar_events
mock_tests = db.mock_tests
test_attempts = db.test_attempts
support_contacts = db.support_contacts
announcements = db.announcements

# Placement-specific collections
placement_contacts = db.placement_contacts  # Placement team members
drive_updates = db.drive_updates  # Drive-specific updates from placement team

# Resource collections
success_stories = db.success_stories
interview_prep = db.interview_prep
templates = db.templates


# ========================================
# CDC MODULE COLLECTIONS
# ========================================
cdc_members = db.cdc_members
job_notifications = db.job_notifications
placement_stats = db.placement_stats
company_visits = db.company_visits
drive_queries = db.drive_queries  # Student queries for specific drives


# ========================================
# ALUMNI MODULE COLLECTIONS
# ========================================
alumni_posts = db.alumni_posts  # Alumni posts (job opportunities, insights, reviews, events)


# ========================================
# MEETING INFO COLLECTIONS
# ========================================
meetings = db.meetings
meeting_reads = db.meeting_reads  # Student read tracking

# Create indexes for meetings (idempotent - safe to run on every startup)
try:
    meetings.create_index("status")
    meetings.create_index("createdBy")
    meetings.create_index("date")
    meetings.create_index("eligibleBranches")
    meetings.create_index([("status", 1), ("isDeleted", 1)])  # Compound for student queries
    meeting_reads.create_index([("meetingId", 1), ("studentEmail", 1)], unique=True)
except Exception as e:
    print(f"[WARNING] Meeting index creation skipped: {e}")


# ========================================
# SHARED/COMMON COLLECTIONS
# ========================================
audit_logs = db.audit_logs
system_settings = db.system_settings


# ========================================
# HELPER FUNCTIONS
# ========================================
def get_collection(collection_name: str):
    """Get a collection by name"""
    return db[collection_name]


def get_database():
    """Get the database instance"""
    return db


def get_client():
    """Get the MongoDB client"""
    return client


def get_db():
    """FastAPI dependency for database access"""
    return db
