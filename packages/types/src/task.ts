import { User } from './auth';

export type TaskStatus = 'NotStarted' | 'InProgress' | 'Blocked' | 'InReview' | 'Completed';

export type TaskPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export interface Task {
  id: string;
  phaseId: string;
  organizationId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  isInternal: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  assignees: User[];
}

export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  user?: User;
}

export interface Attachment {
  id: string;
  taskId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string;
  createdAt: string;
  uploadedBy?: User;
}
