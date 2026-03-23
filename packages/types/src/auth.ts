import { Role } from './roles';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
}

export interface InvitationToken {
  id: string;
  email: string;
  organizationId: string;
  projectId: string | null;
  role: Role;
  expiresAt: string;
  usedAt: string | null;
  createdById: string;
}
