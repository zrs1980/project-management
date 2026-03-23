import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateTask } from '../hooks/useTasks';
import { useToast } from '@/components/ui/use-toast';
import { useAuthStore } from '@/stores/auth.store';
import { INTERNAL_ROLES } from '@repo/types';
import type { TaskPriority } from '@repo/types';

const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required'),
  description: z.string().optional(),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  dueDate: z.string().optional(),
  isInternal: z.boolean().default(false),
});

type CreateTaskFormValues = z.infer<typeof createTaskSchema>;

interface TaskCreateModalProps {
  open: boolean;
  onClose: () => void;
  phaseId: string;
  orgId: string;
  projectId: string;
}

export function TaskCreateModal({
  open,
  onClose,
  phaseId,
}: TaskCreateModalProps) {
  const { user } = useAuthStore();
  const createMutation = useCreateTask(phaseId);
  const { toast } = useToast();
  const isInternal = user ? INTERNAL_ROLES.includes(user.role) : false;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateTaskFormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: { priority: 'Medium', isInternal: false },
  });

  function handleClose() {
    reset();
    onClose();
  }

  async function onSubmit(data: CreateTaskFormValues) {
    try {
      await createMutation.mutateAsync({
        title: data.title,
        description: data.description,
        priority: data.priority as TaskPriority,
        dueDate: data.dueDate || undefined,
        isInternal: data.isInternal,
      });
      toast({ title: 'Task created', description: `"${data.title}" has been added.` });
      handleClose();
    } catch {
      toast({ title: 'Error', description: 'Failed to create task.', variant: 'destructive' });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
          <DialogDescription>Add a new task to this phase</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Title *</Label>
            <Input
              id="task-title"
              placeholder="Enter task title..."
              {...register('title')}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              placeholder="Optional task description..."
              rows={3}
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Critical">Critical</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-due-date">Due Date</Label>
              <Input id="task-due-date" type="date" {...register('dueDate')} />
            </div>
          </div>

          {isInternal && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="task-internal"
                className="h-4 w-4 rounded border-input"
                {...register('isInternal')}
              />
              <Label htmlFor="task-internal" className="font-normal cursor-pointer">
                Internal only (hidden from customers)
              </Label>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create Task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
