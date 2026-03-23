export enum NotificationType {
  TASK_ASSIGNED = 'TASK_ASSIGNED',
  TASK_COMMENTED = 'TASK_COMMENTED',
  MILESTONE_REACHED = 'MILESTONE_REACHED',
  MILESTONE_APPROVAL_REQUESTED = 'MILESTONE_APPROVAL_REQUESTED',
  INVITATION_SENT = 'INVITATION_SENT',
  PROJECT_MEMBER_ADDED = 'PROJECT_MEMBER_ADDED',
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  resourceType: string | null;
  resourceId: string | null;
  createdAt: string;
}
