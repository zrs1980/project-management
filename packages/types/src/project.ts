import { Role } from './roles';
import { User } from './auth';

export type ProjectStatus = 'Planning' | 'Active' | 'OnHold' | 'Completed' | 'Archived';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  organizationId: string;
  status: ProjectStatus;
  startDate: string | null;
  targetGoLiveDate: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Phase {
  id: string;
  projectId: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  order: number;
  completionPercent: number;
}

export interface Milestone {
  id: string;
  phaseId: string;
  name: string;
  dueDate: string | null;
  requiresSignOff: boolean;
  completedAt: string | null;
  signedOffBy: string | null;
  signedOffAt: string | null;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: Role;
  createdAt: string;
  user?: User;
}
