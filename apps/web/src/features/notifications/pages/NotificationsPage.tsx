import { format, isToday, isYesterday, startOfDay } from 'date-fns';
import { CheckCheck, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { NotificationItem } from '../components/NotificationItem';
import {
  useNotifications,
  useMarkAllNotificationsRead,
} from '../hooks/useNotifications';
import { useToast } from '@/components/ui/use-toast';
import type { Notification } from '@repo/types';

function groupNotificationsByDate(
  notifications: Notification[]
): Array<{ label: string; items: Notification[] }> {
  const groups = new Map<string, Notification[]>();

  for (const notification of notifications) {
    const date = startOfDay(new Date(notification.createdAt));
    let label: string;

    if (isToday(date)) {
      label = 'Today';
    } else if (isYesterday(date)) {
      label = 'Yesterday';
    } else {
      label = format(date, 'MMMM d, yyyy');
    }

    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label)!.push(notification);
  }

  return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
}

export default function NotificationsPage() {
  const { data: notifications, isLoading } = useNotifications();
  const markAllMutation = useMarkAllNotificationsRead();
  const { toast } = useToast();

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;
  const groups = groupNotificationsByDate(notifications ?? []);

  async function handleMarkAllRead() {
    try {
      await markAllMutation.mutateAsync();
      toast({ title: 'All notifications marked as read' });
    } catch {
      toast({ title: 'Error', description: 'Failed to mark notifications as read.', variant: 'destructive' });
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground mt-1">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
              : 'You're all caught up!'}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={markAllMutation.isPending}
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="border rounded-lg overflow-hidden divide-y">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3 px-4 py-3">
              <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="text-center py-16 border rounded-lg">
          <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-40" />
          <p className="text-muted-foreground">No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map(({ label, items }) => (
            <div key={label}>
              <div className="flex items-center gap-3 mb-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {label}
                </p>
                <Separator className="flex-1" />
              </div>
              <div className="border rounded-lg overflow-hidden divide-y">
                {items.map((notification) => (
                  <NotificationItem key={notification.id} notification={notification} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
