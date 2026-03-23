import { Role } from './roles';
import { User } from './auth';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: Role;
  createdAt: string;
  user?: User;
}

export interface CreateOrgDto {
  name: string;
  slug: string;
  logoUrl?: string;
}

export interface UpdateOrgDto {
  name?: string;
  slug?: string;
  logoUrl?: string | null;
}

export interface Team {
  id: string;
  name: string;
  organizationId: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  createdAt: string;
  user?: User;
}
