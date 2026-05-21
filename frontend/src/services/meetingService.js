/**
 * Meeting Service
 *
 * Handles API calls for the Meeting Info system across all roles:
 * - CDC Member: CRUD operations
 * - CDC Director: Approval workflow
 * - Student: Read-only access to approved meetings
 *
 * Uses ONLY live MongoDB data. No mock/static fallbacks.
 */

import { fetchClient } from './apiClient';

// ============================================
// CDC MEMBER APIs — Meeting CRUD
// ============================================

/**
 * Create a new meeting (status = "pending")
 * @param {Object} data - Meeting form data
 * @returns {Promise} Created meeting object
 */
export const createMeeting = async (data) => {
  return fetchClient('/api/cdc/meetings', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

/**
 * Fetch all meetings created by the current CDC member
 * @returns {Promise} Array of meetings
 */
export const getMyMeetings = async () => {
  return fetchClient('/api/cdc/meetings/my');
};

/**
 * Get a single meeting by ID
 * @param {string} id - Meeting ID
 * @returns {Promise} Meeting object
 */
export const getMeetingById = async (id) => {
  return fetchClient(`/api/cdc/meetings/${id}`);
};

/**
 * Update an existing meeting
 * @param {string} id - Meeting ID
 * @param {Object} data - Updated meeting data
 * @returns {Promise} Updated meeting object
 */
export const updateMeeting = async (id, data) => {
  return fetchClient(`/api/cdc/meetings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

/**
 * Soft-delete a meeting (archives it, does NOT permanently delete)
 * @param {string} id - Meeting ID
 * @returns {Promise} Success response
 */
export const deleteMeeting = async (id) => {
  return fetchClient(`/api/cdc/meetings/${id}`, {
    method: 'DELETE',
  });
};

// ============================================
// CDC DIRECTOR APIs — Meeting Approvals
// ============================================

/**
 * Fetch all pending meetings awaiting approval
 * @returns {Promise} Array of pending meetings
 */
export const getPendingMeetings = async () => {
  return fetchClient('/api/director/meetings/pending');
};

/**
 * Fetch all meetings (all statuses) for director review
 * @returns {Promise} Array of all meetings
 */
export const getAllMeetingsDirector = async () => {
  return fetchClient('/api/director/meetings/all');
};

/**
 * Get the count of pending meeting approvals (for badge)
 * @returns {Promise} { count: number }
 */
export const getPendingMeetingCount = async () => {
  return fetchClient('/api/director/meetings/pending-count');
};

/**
 * Approve a pending meeting
 * @param {string} id - Meeting ID
 * @returns {Promise} Updated meeting object
 */
export const approveMeeting = async (id) => {
  return fetchClient(`/api/director/meetings/${id}/approve`, {
    method: 'POST',
  });
};

/**
 * Reject a pending meeting with reason
 * @param {string} id - Meeting ID
 * @param {string} reason - Rejection reason
 * @returns {Promise} Updated meeting object
 */
export const rejectMeeting = async (id, reason) => {
  return fetchClient(`/api/director/meetings/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
};

// ============================================
// STUDENT APIs — Read-only Meeting Access
// ============================================

/**
 * Fetch approved meetings visible to the current student
 * (filtered by eligibility on the backend)
 * @returns {Promise} Array of approved meetings
 */
export const getApprovedMeetings = async () => {
  return fetchClient('/api/student/meetings');
};

/**
 * Mark a meeting as read by the current student
 * @param {string} id - Meeting ID
 * @returns {Promise} Success response
 */
export const markMeetingRead = async (id) => {
  return fetchClient(`/api/student/meetings/${id}/mark-read`, {
    method: 'POST',
  });
};

/**
 * Get count of unread approved meetings for the current student
 * @returns {Promise} { count: number }
 */
export const getUnreadMeetingCount = async () => {
  return fetchClient('/api/student/meetings/unread-count');
};
