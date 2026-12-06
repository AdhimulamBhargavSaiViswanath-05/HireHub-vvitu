import { getApiBaseUrl } from '../config/apiBase.js';

const normalizeInstitution = (item) => {
  if (typeof item === 'string') return item;
  return item?.name || item?.college || item?.university || item?.institution || '';
};

const API_BASE_URL = getApiBaseUrl();
const EDUCATION_LOOKUP_ENDPOINT = import.meta.env.VITE_EDUCATION_LOOKUP_API?.trim() || '/api/student/education-lookup';
const LOOKUP_PROVIDER = String(import.meta.env.VITE_EDUCATION_LOOKUP_PROVIDER || 'official_or_public_live').toLowerCase();
const DATAGOV_API_KEY = import.meta.env.VITE_DATA_GOV_API_KEY || '';
const DATAGOV_SCHOOL_RESOURCE = import.meta.env.VITE_DATA_GOV_SCHOOL_RESOURCE_ID || '';
const DATAGOV_COLLEGE_RESOURCE = import.meta.env.VITE_DATA_GOV_COLLEGE_RESOURCE_ID || '';
const REQUIRE_OFFICIAL_ONLY = String(import.meta.env.VITE_EDU_REQUIRE_OFFICIAL_ONLY || 'false').toLowerCase() === 'true';

const SOURCE_LABELS = {
  official_custom: 'Official Adapter (Configured API)',
  datagov: 'data.gov.in (official)',
  datagov_school: 'data.gov.in School Dataset (official)',
  datagov_college: 'data.gov.in College Dataset (official)',
  hipolabs: 'Hipolabs Universities API (public)',
  live_unavailable: 'Live source unavailable',
  waiting_query: 'Waiting for live query',
  official_required: 'Official source required by configuration',
};

const lastLookupInfo = {
  boards: {
    source: 'waiting_query',
    label: SOURCE_LABELS.waiting_query,
    official: false,
  },
  institutions: {
    source: 'waiting_query',
    label: SOURCE_LABELS.waiting_query,
    official: false,
  },
};

const unique = (items) => Array.from(new Set(items.filter(Boolean)));

const fetchJson = async (url) => {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error('Failed to fetch education lookup data');
  }
  return response.json();
};

const createConfiguredLookupUrl = (term, extraParams = {}) => {
  const baseUrl = API_BASE_URL || window.location.origin;
  const url = new URL(EDUCATION_LOOKUP_ENDPOINT, `${baseUrl}/`);
  url.searchParams.set('q', term);
  Object.entries(extraParams).forEach(([key, value]) => url.searchParams.set(key, value));
  return url;
};

const setLookupInfo = (kind, source, official = false) => {
  lastLookupInfo[kind] = {
    source,
    label: SOURCE_LABELS[source] || source,
    official,
  };
};

const fetchFromConfiguredEndpoint = async (url) => {
  const data = await fetchJson(url.toString());
  const list = Array.isArray(data) ? data : (Array.isArray(data?.results) ? data.results : []);
  return list.map(normalizeInstitution).filter(Boolean);
};

const extractBoardLabel = (record) => {
  if (!record || typeof record !== 'object') return '';
  const boardKey = Object.keys(record).find((key) => key.toLowerCase().includes('board'));
  if (!boardKey) return '';
  return String(record[boardKey] || '').trim();
};

const fetchFromDataGov = async (term, resourceId) => {
  if (!DATAGOV_API_KEY || !resourceId) return [];
  const url = new URL(`https://api.data.gov.in/resource/${resourceId}`);
  url.searchParams.set('api-key', DATAGOV_API_KEY);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '25');
  url.searchParams.set('offset', '0');

  const data = await fetchJson(url.toString());
  const records = Array.isArray(data?.records) ? data.records : [];
  const mapped = records.map(normalizeInstitution).filter(Boolean);
  return mapped.filter((name) => name.toLowerCase().includes(term.toLowerCase()));
};

const fetchBoardsFromDataGov = async (term, resourceId) => {
  if (!DATAGOV_API_KEY || !resourceId) return [];
  const url = new URL(`https://api.data.gov.in/resource/${resourceId}`);
  url.searchParams.set('api-key', DATAGOV_API_KEY);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '50');
  url.searchParams.set('offset', '0');

  const data = await fetchJson(url.toString());
  const records = Array.isArray(data?.records) ? data.records : [];
  return records
    .map(extractBoardLabel)
    .filter(Boolean)
    .filter((name) => name.toLowerCase().includes(term.toLowerCase()));
};

const fetchFromHipolabs = async (term) => {
  const data = await fetchJson(`https://universities.hipolabs.com/search?country=India&name=${encodeURIComponent(term)}`);
  return data.map((item) => item?.name).filter(Boolean);
};

export const educationLookupService = {
  searchBoards: async (query = '') => {
    const term = query.trim().toLowerCase();
    if (!term) {
      setLookupInfo('boards', 'waiting_query', false);
      return [];
    }

    const lookupUrl = EDUCATION_LOOKUP_ENDPOINT
      ? createConfiguredLookupUrl(term, { type: 'boards' })
      : null;

    try {
      if (lookupUrl) {
        const data = await fetchJson(lookupUrl.toString());
        const list = Array.isArray(data) ? data : (Array.isArray(data?.results) ? data.results : []);
        const boards = list.map((item) => String(normalizeInstitution(item)).trim()).filter(Boolean);
        setLookupInfo('boards', 'official_custom', true);
        return unique(boards).slice(0, 12);
      }

      if (DATAGOV_SCHOOL_RESOURCE && DATAGOV_API_KEY) {
        const boards = await fetchBoardsFromDataGov(term, DATAGOV_SCHOOL_RESOURCE);
        if (boards.length > 0) {
          setLookupInfo('boards', 'datagov_school', true);
          return unique(boards).slice(0, 12);
        }
      }

      if (REQUIRE_OFFICIAL_ONLY) {
        setLookupInfo('boards', 'official_required', true);
        return [];
      }

      setLookupInfo('boards', 'live_unavailable', false);
      return [];
    } catch {
      if (REQUIRE_OFFICIAL_ONLY) {
        setLookupInfo('boards', 'official_required', true);
      } else {
        setLookupInfo('boards', 'live_unavailable', false);
      }
      return [];
    }
  },

  searchInstitutions: async (query = '') => {
    const term = query.trim();
    if (term.length < 2) {
      setLookupInfo('institutions', 'waiting_query', false);
      return [];
    }

    const lookupUrl = EDUCATION_LOOKUP_ENDPOINT
      ? createConfiguredLookupUrl(term)
      : null;

    try {
      if (lookupUrl) {
        const apiResults = await fetchFromConfiguredEndpoint(lookupUrl);
        setLookupInfo('institutions', 'official_custom', true);
        return unique(apiResults).slice(0, 12);
      }

      if (LOOKUP_PROVIDER === 'data_gov' || LOOKUP_PROVIDER === 'official_or_public_live') {
        if (DATAGOV_COLLEGE_RESOURCE && DATAGOV_API_KEY) {
          const dataGovResults = await fetchFromDataGov(term, DATAGOV_COLLEGE_RESOURCE);
          if (dataGovResults.length > 0) {
            setLookupInfo('institutions', 'datagov_college', true);
            return unique(dataGovResults).slice(0, 12);
          }
        }

        if (DATAGOV_SCHOOL_RESOURCE && DATAGOV_API_KEY) {
          const schoolResults = await fetchFromDataGov(term, DATAGOV_SCHOOL_RESOURCE);
          if (schoolResults.length > 0) {
            setLookupInfo('institutions', 'datagov_school', true);
            return unique(schoolResults).slice(0, 12);
          }
        }
      }

      if (REQUIRE_OFFICIAL_ONLY) {
        setLookupInfo('institutions', 'official_required', true);
        return [];
      }

      const publicResults = await fetchFromHipolabs(term);
      setLookupInfo('institutions', 'hipolabs', false);
      return unique(publicResults).slice(0, 12);
    } catch {
      if (REQUIRE_OFFICIAL_ONLY) {
        setLookupInfo('institutions', 'official_required', true);
      } else {
        setLookupInfo('institutions', 'live_unavailable', false);
      }
      return [];
    }
  },

  getLookupInfo: (kind = 'institutions') => {
    if (kind === 'boards') return lastLookupInfo.boards;
    return lastLookupInfo.institutions;
  },

  getProviderSummary: () => {
    return {
      provider: LOOKUP_PROVIDER,
      configuredEndpoint: Boolean(EDUCATION_LOOKUP_ENDPOINT),
      dataGovConfigured: Boolean(DATAGOV_API_KEY && (DATAGOV_COLLEGE_RESOURCE || DATAGOV_SCHOOL_RESOURCE)),
      notes: [
        'Set VITE_EDUCATION_LOOKUP_API to use your official backend adapter (recommended).',
        'Set VITE_EDUCATION_LOOKUP_PROVIDER=data_gov with resource IDs to use data.gov.in directly.',
      ],
    };
  },
};