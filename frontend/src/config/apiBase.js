/**
 * API origin used by fetch / OAuth redirects.
 *
 * - unset (local Vite): defaults to http://localhost:8000
 * - empty string (Docker / nginx same-origin): '' so /api, /auth, /queries hit nginx → backend
 */
export function getApiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL;
  if (raw === undefined || raw === null) {
    if (import.meta.env.BASE_URL !== '/') {
      throw new Error('VITE_API_URL is required for production deployments.');
    }
    return 'http://localhost:8000';
  }
  const normalized = String(raw).trim().replace(/\/+$/, '');
  if (!normalized && import.meta.env.BASE_URL !== '/') {
    throw new Error('VITE_API_URL is required for production deployments.');
  }
  return normalized;
}

export function getAppUrl(path) {
  const target = String(path || '/');
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target)) {
    return target;
  }

  const configuredBase = String(import.meta.env.BASE_URL || '/');
  const base = configuredBase.endsWith('/') ? configuredBase : `${configuredBase}/`;
  return `${base}${target.replace(/^\/+/, '')}`;
}
