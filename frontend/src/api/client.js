const API_BASE = import.meta.env?.VITE_API_URL !== undefined
  ? import.meta.env.VITE_API_URL
  : (typeof window !== 'undefined' ? '' : 'http://localhost:3000');

class ApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...options.headers,
    };
    const config = {
      credentials: 'include',
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        // SEC-10: Global 401 handling for expired or invalid sessions
        if (
          response.status === 401 &&
          !endpoint.includes('/auth/login') &&
          !endpoint.includes('/auth/register')
        ) {
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(
              new CustomEvent('aegis:unauthorized', { detail: { endpoint, status: 401 } })
            );
          }
        }
        const errorObj = data && typeof data.error === 'object' ? data.error : {};
        const errorCode = errorObj.code || data.code || 'UNKNOWN_ERROR';
        const errorMessage = errorObj.message || data.message || (typeof data.error === 'string' ? data.error : 'An error occurred');
        throw new ApiError(errorCode, errorMessage, response.status);
      }

      return data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('NETWORK_ERROR', error.message || 'Network error', 0);
    }
  }

  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async del(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient(API_BASE);

export const authApi = {
  login: (credentials) => apiClient.post('/api/v1/auth/login', credentials),
  register: (userData) => apiClient.post('/api/v1/auth/register', userData),
  logout: () => apiClient.post('/api/v1/auth/logout', {}),
  getMe: () => apiClient.get('/api/v1/auth/me'),
  updateProfile: (profileData) => apiClient.put('/api/v1/auth/profile', profileData),
  changePassword: (passwordData) => apiClient.put('/api/v1/auth/password', passwordData),
};

export { ApiError };
