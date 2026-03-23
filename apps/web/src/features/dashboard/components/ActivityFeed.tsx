import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import type { ActivityEntry } from '../hooks/useDashboard';

interface ActivityFeedProps {
  activities: ActivityEntry[];
  isLoading?: boolean;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatActivity(entry: ActivityEntry): string {
  const actionMap: Record<string, string> = {
    task_created: `created task "${entry.entityName}"`,
    task_updated: `updated task "${entry.entityName}"`,
    task_completed: `completed task "${entry.entityName}"`,
    task_commented: `commented on "${entry.entityName}"`,
    milestone_completed: `completed milestone "${entry.entityName}"`,
    milestone_signed_off: `signed off on "${entry.entityName}"`,
    project_created: `created project "${entry.entityName}"`,
    member_added: `added a member to "${entry.entityName}"`,
    file_uploaded: `uploaded "${entry.entityName}"`,
  };

  return actionMap[entry.action] ?? `performed action on "${entry.entityName}"`;
}

export function ActivityFeed({ activities, isLoading }: ActivityFeedProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        No recent activity to display.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((entry) => (
        <div key={entry.id} className="flex gap-3">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage src={entry.userAvatarUrl ?? undefined} alt={entry.userName} />
            <AvatarFallback className="text-xs">{getInitials(entry.userName)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm">
              <span className="font-medium">{entry.userName}</span>{' '}
              <span className="text-muted-foreground">{formatActivity(entry)}</span>
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
