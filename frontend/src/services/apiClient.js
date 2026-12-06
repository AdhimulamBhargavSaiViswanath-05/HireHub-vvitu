import { getApiBaseUrl, getAppUrl } from '../config/apiBase';

const BASE_URL = getApiBaseUrl();

let refreshInFlight = null;

/**
 * Silently replace the access token via POST /auth/refresh.
 * Deduplicates concurrent callers. Does not clear session on failure
 * (caller decides — e.g. AuthContext vs 401 interceptor).
 */
export const refreshAccessToken = async () => {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const token = sessionStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token to refresh');
    }

    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-cache',
    });

    if (!res.ok) {
      throw new Error('Token refresh failed');
    }

    const data = await res.json();
    if (!data?.access_token) {
      throw new Error('Token refresh returned no access_token');
    }

    sessionStorage.setItem('access_token', data.access_token);
    return data.access_token;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
};

const clearSessionAndRedirect = () => {
  try {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('user_info');
    if (typeof window !== 'undefined') {
      window.location.replace(getAppUrl('/select-role'));
    }
  } catch (e) {
    /* ignore */
  }
};

export const fetchClient = async (endpoint, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const { skipAuthRedirect, _retried, ...fetchOptions } = options;

  const token = sessionStorage.getItem('access_token');

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...fetchOptions,
    cache: 'no-cache',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...fetchOptions.headers,
    },
  });

  if (!res.ok) {
    // Attempt one silent refresh on auth failure, then retry the request
    if (res.status === 401 && !_retried && !skipAuthRedirect) {
      let refreshed = false;
      try {
        await refreshAccessToken();
        refreshed = true;
      } catch {
        clearSessionAndRedirect();
      }
      if (refreshed) {
        return fetchClient(endpoint, { ...options, _retried: true });
      }
    } else if (res.status === 401 && !skipAuthRedirect) {
      clearSessionAndRedirect();
    }

    let message = 'Something went wrong';
    try {
      const err = await res.json();
      if (Array.isArray(err.detail)) {
        message = err.detail
          .map((item) => {
            const field = Array.isArray(item.loc) ? item.loc.join('.') : 'field';
            return `${field}: ${item.msg}`;
          })
          .join(' | ');
      } else {
        message = err.detail || err.message || message;
      }
    } catch {}
    throw new Error(message);
  }

  const contentType = res.headers.get('content-type');

  if (contentType && contentType.includes('application/json')) {
    return res.json();
  }

  return res;
};
