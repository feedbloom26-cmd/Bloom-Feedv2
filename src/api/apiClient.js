/**
 * Vercel API Client
 * 
 * Replaces the legacy Base44 SDK.
 * All backend routes will now be directed to Vercel Serverless Functions (or Edge Functions)
 * residing in the `/api/*` directory in the future (or a dedicated backend Vercel project).
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = {
  /**
   * Universal fetch wrapper for Vercel endpoints
   * @param {string} endpoint - e.g., '/auth/me'
   * @param {object} options - Fetch options
   */
  async fetch(endpoint, options = {}) {
    const defaultHeaders = {
      'Content-Type': 'application/json',
      // 'Authorization': `Bearer ${localStorage.getItem('token')}` // Example auth integration
    };

    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await window.fetch(`${API_BASE_URL}${endpoint}`, config);
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      // Attempt to parse JSON, fallback to text
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        return await response.json();
      } else {
        return await response.text();
      }
    } catch (error) {
      console.error(`[API Client Error] ${endpoint}:`, error);
      throw error;
    }
  },

  get(endpoint, options) {
    return this.fetch(endpoint, { method: 'GET', ...options });
  },

  post(endpoint, data, options) {
    return this.fetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    });
  },

  put(endpoint, data, options) {
    return this.fetch(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options,
    });
  },

  delete(endpoint, options) {
    return this.fetch(endpoint, { method: 'DELETE', ...options });
  }
};
