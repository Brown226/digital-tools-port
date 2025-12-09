import { apiClient } from './apiClient';
import { User, Tool, Feedback, DownloadLog, ToolVersion, UserRole } from '../types';

const toQuery = (params: Record<string, string | undefined>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`)
    .join('&');

export const backendService = {
  async login(email: string, password: string) {
    const res = await apiClient.post<{ token: string; user: User }>('/auth/login', { email, password });
    apiClient.setToken(res.token);
    return res.user;
  },
  async register(payload: { email: string; password: string; realName?: string; department?: string }) {
    const res = await apiClient.post<{ token: string; user: User }>('/auth/register', payload);
    apiClient.setToken(res.token);
    return res.user;
  },
  async me() {
    const res = await apiClient.get<{ user: User }>('/auth/me');
    return res.user;
  },
  logout() {
    apiClient.setToken(null);
  },
  async getCategories() {
    return apiClient.get<string[]>('/categories');
  },
  async addCategory(name: string) {
    return apiClient.post<{ name: string }>('/categories', { name });
  },
  async deleteCategory(name: string) {
    return apiClient.delete(`/categories/${encodeURIComponent(name)}`);
  },
  async getTools() {
    return apiClient.get<(Tool & { versions: ToolVersion[] })[]>('/tools');
  },
  async getTool(id: string) {
    return apiClient.get<Tool & { versions: ToolVersion[] }>(`/tools/${id}`);
  },
  async createTool(payload: {
    name: string;
    description: string;
    category: string;
    icon?: string;
    version: string;
    changelog: string;
    fileUrl: string;
    manualUrl?: string;
    size: string;
  }) {
    return apiClient.post<Tool & { versions: ToolVersion[] }>('/tools', payload);
  },
  async addVersion(toolId: string, payload: { version: string; changelog: string; fileUrl: string; manualUrl?: string; size: string }) {
    return apiClient.post<Tool & { versions: ToolVersion[] }>(`/tools/${toolId}/version`, payload);
  },
  async getFeedback(toolId?: string) {
    const q = toQuery({ toolId });
    return apiClient.get<Feedback[]>(`/feedback${q ? `?${q}` : ''}`);
  },
  async addFeedback(payload: { toolId: string; rating: number; content: string }) {
    return apiClient.post<Feedback>('/feedback', payload);
  },
  async getLogs(userId?: string) {
    const q = toQuery({ userId });
    return apiClient.get<DownloadLog[]>(`/logs${q ? `?${q}` : ''}`);
  },
  async addLog(payload: { toolId: string; toolName: string; version: string; type: '软件' | '说明书' }) {
    return apiClient.post<DownloadLog>('/logs', payload);
  },
  async uploadFile(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post<{ url: string; filename: string; size: number }>('/files/upload', formData);
  },
  async listUsers() {
    return apiClient.get<User[]>('/users');
  },
  async updateUserRole(userId: string, role: UserRole) {
    return apiClient.patch(`/users/${userId}/role`, { role });
  },
};

