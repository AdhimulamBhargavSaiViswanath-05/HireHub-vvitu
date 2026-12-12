import { fetchClient } from './apiClient';

const BASE = '/api/counselor/approvals';

export const counselorApprovalsService = {
  listLoginApprovals: (status = 'pending') => fetchClient(`${BASE}/login?status=${encodeURIComponent(status)}`, { method: 'GET' }),
  handleLoginApproval: (payload) => fetchClient(`${BASE}/login`, { method: 'POST', body: JSON.stringify(payload) }),

  listPersonalDataApprovals: (status = 'pending') => fetchClient(`${BASE}/personal_data?status=${encodeURIComponent(status)}`, { method: 'GET' }),
  handlePersonalDataApproval: (payload) => fetchClient(`${BASE}/personal_data`, { method: 'POST', body: JSON.stringify(payload) }),
};
