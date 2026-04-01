import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5164';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
};

// Users
export const userApi = {
  getAll: () => api.get('/user'),
  getById: (id: number) => api.get(`/user/${id}`),
  getMe: () => api.get('/user/me'),
  create: (data: any) => api.post('/user', data),
  update: (id: number, data: any) => api.put(`/user/${id}`, data),
  getByRole: (role: string) => api.get(`/user/by-role/${role}`),
};

// Applications
export const appApi = {
  getAll: () => api.get('/application'),
  getActive: () => api.get('/application/active'),
  getById: (id: number) => api.get(`/application/${id}`),
  create: (data: any) => api.post('/application', data),
  update: (id: number, data: any) => api.put(`/application/${id}`, data),
};

// Issues
export const issueApi = {
  getAll: (params?: any) => api.get('/issue', { params }),
  getById: (id: number) => api.get(`/issue/${id}`),
  create: (data: any) => api.post('/issue', data),
  assign: (id: number, assignedTo: number) => api.put(`/issue/${id}/assign`, { assignedTo }),
  assignTester: (id: number, testedBy: number) => api.put(`/issue/${id}/assign-tester`, { testedBy }),
  updateStatus: (id: number, status: string, comment?: string) =>
    api.put(`/issue/${id}/status`, { status, comment }),
  addComment: (id: number, comment: string) => api.post(`/issue/${id}/comments`, { comment }),
  getDashboard: () => api.get('/issue/dashboard'),
};

// Files
export const fileApi = {
  upload: (issueId: number, files: FormData) =>
    api.post(`/file/upload/${issueId}`, files, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getImageUrl: (attachmentId: number) => `${API_BASE}/api/file/image/${attachmentId}`,
  downloadUrl: (attachmentId: number) => `${API_BASE}/api/file/download/${attachmentId}`,
  delete: (attachmentId: number) => api.delete(`/file/${attachmentId}`),
};

// SLA
export const slaApi = {
  getAll: () => api.get('/sla'),
  getByApp: (appId: number) => api.get(`/sla/by-app/${appId}`),
  create: (data: any) => api.post('/sla', data),
  update: (id: number, data: any) => api.put(`/sla/${id}`, data),
  delete: (id: number) => api.delete(`/sla/${id}`),
};

export default api;
