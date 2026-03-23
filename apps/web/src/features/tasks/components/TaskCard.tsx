import { Link } from 'react-router-dom';
import { CalendarDays, Lock } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/lib/constants';
import type { Task, TaskStatus, TaskPriority } from '@repo/types';

interface TaskCardProps {
  task: Task;
  orgId: string;
  projectId: string;
}

const priorityDotColor: Record<TaskPriority, string> = {
  Critical: 'bg-red-500',
  High: 'bg-orange-500',
  Medium: 'bg-yellow-500',
  Low: 'bg-blue-400',
};

const statusBadgeVariant: Record<TaskStatus, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info'> = {
  NotStarted: 'secondary',
  InProgress: 'info',
  Blocked: 'destructive',
  InReview: 'warning',
  Completed: 'success',
};

const statusLabels: Record<TaskStatus, string> = {
  NotStarted: 'Not Started',
  InProgress: 'In Progress',
  Blocked: 'Blocked',
  InReview: 'In Review',
  Completed: 'Completed',
};

function getInitials(name: string): string {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export function TaskCard({ task, orgId, projectId }: TaskCardProps) {
  return (
    <Link
      to={ROUTES.ORG_PROJECT_TASK(orgId, projectId, task.id)}
      className="block rounded-md border bg-card p-3 hover:shadow-sm hover:border-primary/30 transition-all"
    >
      <div className="flex items-start gap-2.5">
        {/* Priority dot */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className={cn(
                'mt-1.5 h-2 w-2 rounded-full flex-shrink-0',
                priorityDotColor[task.priority]
              )}
            />
          </TooltipTrigger>
          <TooltipContent>{task.priority} Priority</TooltipContent>
        </Tooltip>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium truncate">{task.title}</p>
            <div className="flex items-center gap-1 flex-shrink-0">
              {task.isInternal && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>Internal only</TooltipContent>
                </Tooltip>
              )}
              <Badge variant={statusBadgeVariant[task.status]} className="text-xs h-5">
                {statusLabels[task.status]}
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            {/* Assignees */}
            {task.assignees.length > 0 && (
              <div className="flex -space-x-1.5">
                {task.assignees.slice(0, 3).map((assignee) => (
                  <Tooltip key={assignee.id}>
                    <TooltipTrigger asChild>
                      <Avatar className="h-5 w-5 border border-background">
                        <AvatarImage src={assignee.avatarUrl ?? undefined} />
                        <AvatarFallback className="text-[9px]">
                          {getInitials(assignee.name)}
                        </AvatarFallback>
                      </Avatar>
                    </TooltipTrigger>
                    <TooltipContent>{assignee.name}</TooltipContent>
                  </Tooltip>
                ))}
                {task.assignees.length > 3 && (
                  <div className="h-5 w-5 rounded-full bg-muted border border-background flex items-center justify-center text-[9px] font-medium">
                    +{task.assignees.length - 3}
                  </div>
                )}
              </div>
            )}

            {/* Due date */}
            {task.dueDate && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3 w-3" />
                {format(new Date(task.dueDate), 'MMM d')}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
