/**
 * Axios API Service
 * Centralized HTTP client with interceptors for auth and error handling
 */

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ApiResponse } from '../types';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';


export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor — attach JWT token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('socioreact_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('socioreact_token');
      localStorage.removeItem('socioreact_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
  createUser: (data: object) => api.post('/auth/users', data),
};

// ─── Leads API ────────────────────────────────────────────────────────────────
export const leadsApi = {
  getAll: (params?: object) => api.get('/leads', { params }),
  getById: (id: string) => api.get(`/leads/${id}`),
  create: (data: object) => api.post('/leads', data),
  update: (id: string, data: object) => api.put(`/leads/${id}`, data),
  delete: (id: string) => api.delete(`/leads/${id}`),
  bulkDelete: (ids: string[]) => api.post('/leads/bulk-delete', { ids }),
  bulkAssign: (ids: string[], assignedToId: string) =>
    api.post('/leads/bulk-assign', { ids, assignedToId }),
  importFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/leads/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getPipeline: (params?: object) => api.get('/leads/pipeline', { params }),
  updatePipelineStage: (id: string, stage: string) =>
    api.patch(`/leads/${id}/pipeline-stage`, { stage }),
  addNote: (id: string, note: string) =>
    api.post(`/leads/${id}/notes`, { note }),
};

// ─── Campaigns API ────────────────────────────────────────────────────────────
export const campaignsApi = {
  getAll: (params?: object) => api.get('/campaigns', { params }),
  getById: (id: string) => api.get(`/campaigns/${id}`),
  create: (data: object) => api.post('/campaigns', data),
  update: (id: string, data: object) => api.put(`/campaigns/${id}`, data),
  delete: (id: string) => api.delete(`/campaigns/${id}`),
  send: (id: string, smtpConfigId?: string) =>
    api.post(`/campaigns/${id}/send`, { smtpConfigId }),
  pause: (id: string) => api.post(`/campaigns/${id}/pause`),
  addLeads: (id: string, leadIds: string[]) =>
    api.post(`/campaigns/${id}/leads`, { leadIds }),
};

// ─── Templates API ────────────────────────────────────────────────────────────
export const templatesApi = {
  getAll: (params?: object) => api.get('/templates', { params }),
  getById: (id: string) => api.get(`/templates/${id}`),
  create: (data: object) => api.post('/templates', data),
  update: (id: string, data: object) => api.put(`/templates/${id}`, data),
  delete: (id: string) => api.delete(`/templates/${id}`),
  duplicate: (id: string) => api.post(`/templates/${id}/duplicate`),
  getVariables: () => api.get('/templates/variables'),
};

// ─── AI API ───────────────────────────────────────────────────────────────────
export const aiApi = {
  generateEmail: (data: object) => api.post('/ai/generate-email', data),
  scoreLead: (data: object) => api.post('/ai/score-lead', data),
  testConnection: () => api.get('/ai/test-connection'),
  getConfig: () => api.get('/ai/config'),
  saveConfig: (data: object) => api.post('/ai/config', data),
};

// ─── Emails API ──────────────────────────────────────────────────────────────
export const emailsApi = {
  sendDirect: (data: { to: string; subject: string; html: string; leadId?: string; smtpConfigId?: string }) =>
    api.post('/emails/send', data),
};

// ─── Analytics API ────────────────────────────────────────────────────────────
export const analyticsApi = {
  getOverview: () => api.get('/analytics/overview'),
  getLeadsPerMonth: () => api.get('/analytics/leads-per-month'),
  getEmailsPerWeek: () => api.get('/analytics/emails-per-week'),
  getPipelineDistribution: () => api.get('/analytics/pipeline-distribution'),
  getCampaignPerformance: () => api.get('/analytics/campaign-performance'),
  getRecentActivity: (limit?: number) =>
    api.get('/analytics/recent-activity', { params: { limit } }),
  getUpcomingFollowUps: (limit?: number) =>
    api.get('/analytics/upcoming-followups', { params: { limit } }),
};

// ─── Tasks API ────────────────────────────────────────────────────────────────
export const tasksApi = {
  getAll: (params?: object) => api.get('/tasks', { params }),
  create: (data: object) => api.post('/tasks', data),
  update: (id: string, data: object) => api.put(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

// ─── Users API ────────────────────────────────────────────────────────────────
export const usersApi = {
  getAll: () => api.get('/users'),
  getById: (id: string) => api.get(`/users/${id}`),
  update: (id: string, data: object) => api.put(`/users/${id}`, data),
  updateProfile: (data: object) => api.put('/users/profile', data),
  toggleStatus: (id: string) => api.patch(`/users/${id}/status`),
  delete: (id: string) => api.delete(`/users/${id}`),
  getNotifications: () => api.get('/users/notifications'),
  markNotificationRead: (id?: string) =>
    api.patch(id ? `/users/notifications/${id}/read` : '/users/notifications/read', { all: !id }),
};

// ─── Settings API ─────────────────────────────────────────────────────────────
export const settingsApi = {
  getSMTPConfigs: () => api.get('/settings/smtp'),
  createSMTP: (data: object) => api.post('/settings/smtp', data),
  updateSMTP: (id: string, data: object) => api.put(`/settings/smtp/${id}`, data),
  deleteSMTP: (id: string) => api.delete(`/settings/smtp/${id}`),
  testSMTP: (data: object) => api.post('/settings/smtp/test', data),
  sendTestEmail: (to: string, smtpConfigId?: string) =>
    api.post('/settings/smtp/send-test', { to, smtpConfigId }),
};

// ─── Reports API ──────────────────────────────────────────────────────────────
export const reportsApi = {
  exportLeads: (params?: object) =>
    api.get('/reports/leads', { params, responseType: 'blob' }),
  exportCampaigns: (params?: object) =>
    api.get('/reports/campaigns', { params, responseType: 'blob' }),
  getSummary: () => api.get('/reports/summary'),
};

// ─── Lead Finder API ────────────────────────────────────────────────────────────
export const leadFinderApi = {
  discover: (data: { query?: string; specialization?: string; city?: string; limit?: number }) => 
    api.post('/lead-finder/discover', data),
  getAll: (params?: object) => api.get('/lead-finder', { params }),
  getById: (id: string) => api.get(`/lead-finder/${id}`),
};

// ─── WhatsApp API ──────────────────────────────────────────────────────────
export const whatsappApi = {
  generate: (data: { leadId: string; tone?: string; customInstructions?: string; enableEmoji?: boolean }) =>
    api.post('/whatsapp/generate', data),
  bulkGenerate: (data: { leadIds: string[]; tone?: string; customInstructions?: string; enableEmoji?: boolean }) =>
    api.post('/whatsapp/bulk-generate', data),
  markOpened: (id: string) => api.patch(`/whatsapp/${id}/opened`),
  markCopied: (id: string) => api.patch(`/whatsapp/${id}/copied`),
  confirmSent: (id: string) => api.patch(`/whatsapp/${id}/confirm-sent`),
  setReplyStatus: (id: string, replyStatus: string) =>
    api.patch(`/whatsapp/${id}/reply-status`, { replyStatus }),
  getByLead: (leadId: string) => api.get(`/whatsapp/lead/${leadId}`),
  getAnalytics: () => api.get('/whatsapp/analytics'),
};

// ─── System / Health API ────────────────────────────────────────────────────────────────
export const systemApi = {
  getStatus: () => api.get('/system/status'),
};

export default api;
