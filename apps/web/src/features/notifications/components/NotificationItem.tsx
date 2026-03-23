import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  CheckSquare,
  MessageSquare,
  Flag,
  UserPlus,
  Bell,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMarkNotificationRead } from '../hooks/useNotifications';
import { ROUTES } from '@/lib/constants';
import type { Notification, NotificationType } from '@repo/types';

interface NotificationItemProps {
  notification: Notification;
}

const notificationIcons: Record<NotificationType, React.ComponentType<{ className?: string }>> = {
  TASK_ASSIGNED: CheckSquare,
  TASK_COMMENTED: MessageSquare,
  MILESTONE_REACHED: Flag,
  MILESTONE_APPROVAL_REQUESTED: Flag,
  INVITATION_SENT: UserPlus,
  PROJECT_MEMBER_ADDED: UserPlus,
};

const notificationColors: Record<NotificationType, string> = {
  TASK_ASSIGNED: 'text-blue-500',
  TASK_COMMENTED: 'text-green-500',
  MILESTONE_REACHED: 'text-purple-500',
  MILESTONE_APPROVAL_REQUESTED: 'text-yellow-500',
  INVITATION_SENT: 'text-pink-500',
  PROJECT_MEMBER_ADDED: 'text-pink-500',
};

function getResourceUrl(notification: Notification): string | null {
  if (!notification.resourceType || !notification.resourceId) return null;

  switch (notification.resourceType) {
    case 'task':
      return `/tasks/${notification.resourceId}`;
    case 'project':
      return null; // Would need orgId
    default:
      return null;
  }
}

export function NotificationItem({ notification }: NotificationItemProps) {
  const navigate = useNavigate();
  const markReadMutation = useMarkNotificationRead();

  const Icon = notificationIcons[notification.type] ?? Bell;
  const iconColor = notificationColors[notification.type] ?? 'text-muted-foreground';

  async function handleClick() {
    if (!notification.isRead) {
      await markReadMutation.mutateAsync(notification.id);
    }
    const url = getResourceUrl(notification);
    if (url) navigate(url);
  }

  return (
    <div
      className={cn(
        'flex gap-3 px-4 py-3 transition-colors',
        !notification.isRead && 'bg-primary/5',
        getResourceUrl(notification) && 'cursor-pointer hover:bg-muted/50'
      )}
      onClick={handleClick}
      role={getResourceUrl(notification) ? 'button' : undefined}
      tabIndex={getResourceUrl(notification) ? 0 : undefined}
    >
      <div
        className={cn(
          'flex-shrink-0 mt-0.5 h-8 w-8 rounded-full flex items-center justify-center',
          'bg-muted'
        )}
      >
        <Icon className={cn('h-4 w-4', iconColor)} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium leading-tight">{notification.title}</p>
          {!notification.isRead && (
            <div className="flex-shrink-0 h-2 w-2 rounded-full bg-primary mt-1" />
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notification.body}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
        </p>
      </div>
    </div>
  );
}
