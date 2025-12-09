export enum UserRole {
  ADMIN = 'ADMIN',
  SECONDARY_ADMIN = 'SECONDARY_ADMIN',
  USER = 'USER',
}

export interface User {
  id: string;
  username: string;
  realName?: string;
  department?: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  avatar?: string;
  joinedAt: string;
}

export interface ToolVersion {
  id: string;
  toolId: string;
  version: string;
  changelog: string;
  fileUrl: string;
  manualUrl?: string;
  createdAt: string;
  size: string;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: string;
  authorId: string;
  icon?: string;
  updatedAt: string;
}

export interface Feedback {
  id: string;
  toolId: string;
  userId: string;
  username: string;
  rating: number;
  content: string;
  createdAt: string;
}

export interface DownloadLog {
  id: string;
  userId: string;
  username: string;
  toolId: string;
  toolName: string;
  version: string;
  type: '软件' | '说明书';
  downloadedAt: string;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  details?: string;
  createdAt: string;
}

