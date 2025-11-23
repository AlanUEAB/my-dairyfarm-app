// Simple API helper for frontend to call backend
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5011/api';

async function request(path, options = {}) {
  try {
    const url = `${BASE_URL}${path}`;
    console.log('Making API request to:', url);

    // Set up headers
    options.headers = {
      ...options.headers,
      'Content-Type': 'application/json',
    };

    // Handle authentication
    if (!path.startsWith('/auth/login') && !path.startsWith('/auth/register-manager')) {
      const token = sessionStorage.getItem('token');
      const user = JSON.parse(sessionStorage.getItem('user') || 'null');
      
      console.log('Auth check:', {
        hasToken: !!token,
        hasUser: !!user,
        userRole: user?.role,
        endpoint: path
      });

      if (!token || !user || !user.role) {
        console.error('Authentication required but not found');
        // Clear any stale data
        sessionStorage.clear();
        throw new Error('No authentication token found. Please log in again.');
      }
      
      // Add token to headers
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    // Attempt the fetch with timeout
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      const res = await fetch(url, {
        ...options,
        signal: controller.signal,
        credentials: 'include'
      });

      clearTimeout(timeout);

      // Handle HTTP errors
      if (!res.ok) {
        const text = await res.text();
        let body;
        try {
          body = JSON.parse(text);
        } catch (e) {
          body = { message: text || 'Server returned an error' };
        }

        const err = new Error(body.message || `HTTP Error ${res.status}`);
        err.status = res.status;
        err.body = body;
        throw err;
      }

      // Parse JSON response
      const data = await res.json();
      
      // Validate response format
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid API response format');
      }

      return data;

    } catch (fetchError) {
      clearTimeout(timeout);
      if (fetchError.name === 'AbortError') {
        throw new Error('Request timed out. Please try again.');
      }
      throw fetchError;
    }

  } catch (error) {
    // Enhanced error handling
    if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to server. Please check your internet connection and try again.');
    }

    // Add request context to error
    error.context = {
      url: `${BASE_URL}${path}`,
      method: options.method || 'GET',
      timestamp: new Date().toISOString()
    };

    throw error;
  }
}

export default {
  // Standard HTTP methods
  get: (path) => request(path, { method: 'GET', credentials: 'include' }),
  post: (path, data) => request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'include' }),
  put: (path, data) => request(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'include' }),
  patch: (path, data) => request(path, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : JSON.stringify({}), credentials: 'include' }),
  delete: (path) => request(path, { method: 'DELETE', credentials: 'include' }),

  // Shop and farmer registration methods
  registerFarmer: (data) => request('/farmers/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  }),

  searchFarmer: (farmerId) => request(`/shops/farmers/search?farmerId=${encodeURIComponent(farmerId)}`, {
    method: 'GET',
    credentials: 'include'
  }),

  getFarmerShops: (farmerId) => request(`/shops/farmers/${farmerId}/shops`, {
    method: 'GET',
    credentials: 'include'
  }),

  addShopToFarmer: (farmerId, shopData) => request(`/shops/farmers/${farmerId}/shops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(shopData),
    credentials: 'include'
  })
  ,

  // Admin endpoints
  adminGetUsers: () => request('/admin/users', { method: 'GET', credentials: 'include' }),
  adminDeleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE', credentials: 'include' }),
  adminGetShops: () => request('/admin/shops', { method: 'GET', credentials: 'include' }),
  adminDeleteShop: (id) => request(`/admin/shops/${id}`, { method: 'DELETE', credentials: 'include' }),
  // Admin payments
  adminGetPaymentQueue: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.shopId) params.append('shopId', filters.shopId);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    const queryString = params.toString();
    return request(`/payments/queue${queryString ? '?' + queryString : ''}`);
  },
  
  // Admin payment management
  adminInitiatePayment: (id, data) => request(`/payments/${id}/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  }),

  adminGetPayment: (id) => request(`/payments/${id}`, {
    method: 'GET',
    credentials: 'include'
  }),

  adminGetPaymentHistory: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.shopId) params.append('shopId', filters.shopId);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.status) params.append('status', filters.status);
    if (filters.method) params.append('method', filters.method);
    const queryString = params.toString();
    return request(`/admin/payments${queryString ? '?' + queryString : ''}`);
  },

  adminUpdatePaymentStatus: (id, status, data = {}) => request(`/payments/${id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, ...data }),
    credentials: 'include'
  }),

  // Suggestions / complaints
  submitSuggestion: (body) => request('/suggestions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'include' }),
  getSuggestions: (query = '') => request(`/suggestions${query ? '?' + query : ''}`, { method: 'GET', credentials: 'include' }),
  getMySuggestions: () => request('/suggestions/mine', { method: 'GET', credentials: 'include' }),
  postSuggestionMessage: (id, body) => request(`/suggestions/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'include' }),

  // Notifications
  getNotifications: (page = 1, limit = 50) => request(`/notifications?page=${page}&limit=${limit}`, { method: 'GET', credentials: 'include' }),
  getUnreadCount: () => request('/notifications/unread/count', { method: 'GET', credentials: 'include' }),
  markNotificationAsRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}), credentials: 'include' }),
  markAllNotificationsAsRead: () => request('/notifications/mark-all/read', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}), credentials: 'include' }),
  deleteNotification: (id) => request(`/notifications/${id}`, { method: 'DELETE', credentials: 'include' }),

  // Shopkeeper endpoints
  getMyRecorded: () => request('/milk/recorded', { method: 'GET', credentials: 'include' }),
  approveRecord: (id) => request(`/milk/${id}/approve`, { method: 'PATCH', credentials: 'include' }),
  sendRecordToManager: (id) => request(`/milk/${id}/send`, { method: 'PATCH', credentials: 'include' }),

  // Admin: farmer registrations
  adminGetRegistrations: () => request('/admin/farmer-registrations', { method: 'GET', credentials: 'include' }),
  adminApproveRegistration: (id) => request(`/admin/farmer-registrations/${id}/approve`, { method: 'PUT', credentials: 'include' }),
  adminRejectRegistration: (id, body) => request(`/admin/farmer-registrations/${id}/reject`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'include' })
};
