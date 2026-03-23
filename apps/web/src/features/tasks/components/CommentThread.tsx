import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/stores/auth.store';
import { useUpdateComment, useDeleteComment } from '../hooks/useComments';
import { useToast } from '@/components/ui/use-toast';
import type { Comment } from '@repo/types';

interface CommentThreadProps {
  comments: Comment[];
  taskId: string;
}

function getInitials(name: string): string {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function CommentItem({ comment, taskId }: { comment: Comment; taskId: string }) {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const updateMutation = useUpdateComment(taskId);
  const deleteMutation = useDeleteComment(taskId);
  const { toast } = useToast();

  const isOwn = user?.id === comment.userId;

  async function handleUpdate() {
    if (!editBody.trim()) return;
    try {
      await updateMutation.mutateAsync({ commentId: comment.id, body: editBody.trim() });
      setIsEditing(false);
    } catch {
      toast({ title: 'Error', description: 'Failed to update comment.', variant: 'destructive' });
    }
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(comment.id);
      toast({ title: 'Comment deleted' });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete comment.', variant: 'destructive' });
    }
  }

  return (
    <div className="flex gap-3 group">
      <Avatar className="h-8 w-8 flex-shrink-0 mt-0.5">
        <AvatarImage src={comment.user?.avatarUrl ?? undefined} />
        <AvatarFallback className="text-xs">
          {comment.user ? getInitials(comment.user.name) : '?'}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{comment.user?.name ?? 'Unknown'}</span>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
          </span>
          {comment.updatedAt !== comment.createdAt && (
            <span className="text-xs text-muted-foreground italic">(edited)</span>
          )}
        </div>

        {isEditing ? (
          <div className="mt-1.5 space-y-2">
            <Textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              rows={3}
              className="resize-none text-sm"
              autoFocus
            />
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                className="h-7 text-xs"
                onClick={handleUpdate}
                disabled={updateMutation.isPending || !editBody.trim()}
              >
                <Check className="mr-1 h-3 w-3" />
                Save
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs"
                onClick={() => { setIsEditing(false); setEditBody(comment.body); }}
              >
                <X className="mr-1 h-3 w-3" />
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-1 flex items-start justify-between gap-2">
            <p className="text-sm text-foreground whitespace-pre-wrap break-words">{comment.body}</p>
            {isOwn && (
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-destructive hover:text-destructive"
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function CommentThread({ comments, taskId }: CommentThreadProps) {
  if (comments.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        No comments yet. Be the first to comment.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {comments
        .filter((c) => !c.deletedAt)
        .map((comment) => (
          <CommentItem key={comment.id} comment={comment} taskId={taskId} />
        ))}
    </div>
  );
}
