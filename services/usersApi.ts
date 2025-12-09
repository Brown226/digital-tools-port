import { apiRequest } from './apiClient';
import { User, UserRole } from '../types';

export const usersApi = {
  list: () => apiRequest<User[]>('/users'),
  updateRole: (id: string, role: UserRole) => apiRequest(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  update: (id: string, userData: Partial<User>) => apiRequest<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(userData) }),
};

