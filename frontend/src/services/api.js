/**
 * Fetch API Client for HireHub
 * Handles API requests with automatic token injection
 */

import { getApiBaseUrl, getAppUrl } from '../config/apiBase';

const BASE_URL = getApiBaseUrl();

const api = {
  async get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  },

  async post(endpoint, data, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async put(endpoint, data, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  },

  async request(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config);

      // Handle 401 Unauthorized
      if (response.status === 401) {
        localStorage.clear();
        window.location.href = getAppUrl('/select-role');
        throw new Error('Unauthorized');
      }

      // Parse response
      const contentType = response.headers.get('content-type');
      let data;
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        const error = new Error(data?.detail || data?.message || 'Request failed');
        error.response = { data, status: response.status };
        throw error;
      }

      return { data, status: response.status };
    } catch (error) {
      if (error.message === 'Unauthorized') {
        throw error;
      }
      console.error('API request failed:', error);
      throw error;
    }
  },
};

export default api;
