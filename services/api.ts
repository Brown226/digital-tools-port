import { apiRequest, uploadFile, setToken, getToken } from './apiClient';
import { User, UserRole, Tool, Feedback, DownloadLog, ToolVersion, Favorite } from '../types';

export interface AuthResponse {
  token: string;
  user: User;
}

export const authApi = {
  login: (email: string, password: string) => apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }), skipAuth: true }),
  register: (payload: { email: string; password: string; realName?: string; department?: string }) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload), skipAuth: true }),
  me: () => apiRequest<{ user: User }>('/auth/me'),
  logout: () => setToken(null),
};

export const categoryApi = {
  list: () => apiRequest<string[]>('/categories'),
  create: (name: string) => apiRequest('/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  remove: (name: string) => apiRequest(`/categories/${encodeURIComponent(name)}`, { method: 'DELETE' }),
};

export const toolApi = {
  list: () => apiRequest<(Tool & { versions: ToolVersion[] })[]>('/tools'),
  create: (payload: { name: string; description: string; category: string; icon?: string; version: Omit<ToolVersion, 'id' | 'toolId' | 'createdAt'> }) =>
    apiRequest('/tools', { method: 'POST', body: JSON.stringify(payload) }),
  addVersion: (toolId: string, payload: Omit<ToolVersion, 'id' | 'toolId' | 'createdAt'>) =>
    apiRequest(`/tools/${toolId}/version`, { method: 'POST', body: JSON.stringify(payload) }),
  delete: (toolId: string) => apiRequest(`/tools/${toolId}`, { method: 'DELETE' }),
};

export const feedbackApi = {
  list: (toolId?: string) => apiRequest<Feedback[]>(toolId ? `/feedback?toolId=${toolId}` : '/feedback'),
  create: (payload: { toolId: string; rating: number; content: string }) =>
    apiRequest('/feedback', { method: 'POST', body: JSON.stringify(payload) }),
};

export const logApi = {
  list: (userId?: string) => apiRequest<DownloadLog[]>(userId ? `/logs?userId=${userId}` : '/logs'),
  add: (payload: { toolId: string; toolName: string; version: string; type: '软件' | '说明书' }) =>
    apiRequest('/logs', { method: 'POST', body: JSON.stringify(payload) }),
};

export const fileApi = {
  uploadFile,
};

export const favoriteApi = {
  list: () => apiRequest<(Favorite & Tool)[]>('/favorites'),
  check: (toolId: string) => apiRequest<{ isFavorite: boolean }>(`/favorites/check/${toolId}`),
  add: (toolId: string) => apiRequest('/favorites', { method: 'POST', body: JSON.stringify({ toolId }) }),
  remove: (toolId: string) => apiRequest(`/favorites/${toolId}`, { method: 'DELETE' }),
};

export const session = {
  setToken,
  getToken,
};

export const roleHelper = {
  hasWriteAccess: (user: User | null) => !!user && (user.role === UserRole.ADMIN || user.role === UserRole.SECONDARY_ADMIN),
  hasRootAccess: (user: User | null) => !!user && user.role === UserRole.ADMIN,
};

