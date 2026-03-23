import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, CalendarDays, Lock, Unlock, Paperclip, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useTask } from '../hooks/useTask';
import { useUpdateTask } from '../hooks/useTasks';
import { useCreateComment } from '../hooks/useComments';
import { TaskStatusSelect } from '../components/TaskStatusSelect';
import { CommentThread } from '../components/CommentThread';
import { CommentInput } from '../components/CommentInput';
import { useAuthStore } from '@/stores/auth.store';
import { INTERNAL_ROLES } from '@repo/types';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import type { TaskStatus, TaskPriority } from '@repo/types';

const priorityColors: Record<TaskPriority, string> = {
  Critical: 'text-red-600 bg-red-50 border-red-200',
  High: 'text-orange-600 bg-orange-50 border-orange-200',
  Medium: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  Low: 'text-blue-600 bg-blue-50 border-blue-200',
};

function getInitials(name: string): string {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TaskDetailPage() {
  const { orgId, projectId, taskId } = useParams<{
    orgId: string;
    projectId: string;
    taskId: string;
  }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data: task, isLoading } = useTask(taskId ?? '');
  const updateMutation = useUpdateTask(taskId ?? '', task?.phaseId);
  const createCommentMutation = useCreateComment(taskId ?? '');
  const { toast } = useToast();
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [descValue, setDescValue] = useState('');

  const isInternal = user ? INTERNAL_ROLES.includes(user.role) : false;

  async function handleStatusChange(status: TaskStatus) {
    try {
      await updateMutation.mutateAsync({ status });
    } catch {
      toast({ title: 'Error', description: 'Failed to update status.', variant: 'destructive' });
    }
  }

  async function handleToggleInternal() {
    if (!task) return;
    try {
      await updateMutation.mutateAsync({ isInternal: !task.isInternal });
    } catch {
      toast({ title: 'Error', description: 'Failed to update task.', variant: 'destructive' });
    }
  }

  async function handleSaveDescription() {
    try {
      await updateMutation.mutateAsync({ description: descValue });
      setIsEditingDesc(false);
      toast({ title: 'Description updated' });
    } catch {
      toast({ title: 'Error', description: 'Failed to update description.', variant: 'destructive' });
    }
  }

  async function handleAddComment(body: string) {
    await createCommentMutation.mutateAsync(body);
  }

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-3xl">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Task not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>Go back</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="flex-shrink-0 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold">{task.title}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <TaskStatusSelect
              value={task.status}
              onChange={handleStatusChange}
              disabled={updateMutation.isPending}
            />
            <Badge
              className={cn('text-xs border', priorityColors[task.priority])}
              variant="outline"
            >
              {task.priority}
            </Badge>
            {task.isInternal && (
              <Badge variant="secondary" className="text-xs">
                <Lock className="mr-1 h-3 w-3" />
                Internal
              </Badge>
            )}
            {isInternal && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={handleToggleInternal}
                disabled={updateMutation.isPending}
              >
                {task.isInternal ? (
                  <><Unlock className="mr-1 h-3 w-3" /> Make visible</>
                ) : (
                  <><Lock className="mr-1 h-3 w-3" /> Make internal</>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-4 text-sm">
        {task.dueDate && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            Due {format(new Date(task.dueDate), 'MMM d, yyyy')}
          </div>
        )}
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Clock className="h-4 w-4" />
          Created {format(new Date(task.createdAt), 'MMM d, yyyy')}
        </div>
      </div>

      {/* Assignees */}
      {task.assignees.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Assignees</p>
          <div className="flex flex-wrap gap-2">
            {task.assignees.map((assignee) => (
              <div key={assignee.id} className="flex items-center gap-2 rounded-full border px-3 py-1">
                <Avatar className="h-5 w-5">
                  <AvatarImage src={assignee.avatarUrl ?? undefined} />
                  <AvatarFallback className="text-[9px]">{getInitials(assignee.name)}</AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium">{assignee.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Separator />

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Description</p>
          {isInternal && !isEditingDesc && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => { setDescValue(task.description ?? ''); setIsEditingDesc(true); }}
            >
              Edit
            </Button>
          )}
        </div>

        {isEditingDesc ? (
          <div className="space-y-2">
            <Textarea
              value={descValue}
              onChange={(e) => setDescValue(e.target.value)}
              rows={5}
              className="resize-none"
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveDescription} disabled={updateMutation.isPending}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setIsEditingDesc(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : task.description ? (
          <p className="text-sm whitespace-pre-wrap">{task.description}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic">No description provided.</p>
        )}
      </div>

      <Separator />

      {/* Tabs for comments and attachments */}
      <Tabs defaultValue="comments">
        <TabsList>
          <TabsTrigger value="comments">
            Comments ({task.comments?.filter((c) => !c.deletedAt).length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="attachments">
            <Paperclip className="mr-1.5 h-3.5 w-3.5" />
            Files ({task.attachments?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comments" className="mt-4 space-y-4">
          <CommentThread comments={task.comments ?? []} taskId={taskId ?? ''} />
          <CommentInput
            onSubmit={handleAddComment}
            isSubmitting={createCommentMutation.isPending}
          />
        </TabsContent>

        <TabsContent value="attachments" className="mt-4">
          {task.attachments && task.attachments.length > 0 ? (
            <div className="space-y-2">
              {task.attachments.map((attachment) => (
                <Card key={attachment.id}>
                  <CardContent className="flex items-center justify-between py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Paperclip className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{attachment.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(attachment.fileSize)} · {attachment.mimeType}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No attachments yet.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
