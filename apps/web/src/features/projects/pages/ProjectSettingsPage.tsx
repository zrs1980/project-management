import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useProject } from '../hooks/useProject';
import { useUpdateProject, useDeleteProject } from '../hooks/useProjects';
import { ROUTES } from '@/lib/constants';
import { useToast } from '@/components/ui/use-toast';
import { useAuthStore } from '@/stores/auth.store';
import { INTERNAL_ROLES } from '@repo/types';
import type { ProjectStatus } from '@repo/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useState } from 'react';

const settingsSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional(),
  status: z.enum(['Planning', 'Active', 'OnHold', 'Completed', 'Archived']),
  startDate: z.string().optional(),
  targetGoLiveDate: z.string().optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function ProjectSettingsPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data: project } = useProject(orgId ?? '', projectId ?? '');
  const updateMutation = useUpdateProject(orgId ?? '', projectId ?? '');
  const deleteMutation = useDeleteProject(orgId ?? '');
  const { toast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const isInternal = user ? INTERNAL_ROLES.includes(user.role) : false;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<SettingsFormValues>({ resolver: zodResolver(settingsSchema) });

  useEffect(() => {
    if (project) {
      reset({
        name: project.name,
        description: project.description ?? '',
        status: project.status,
        startDate: project.startDate?.split('T')[0] ?? '',
        targetGoLiveDate: project.targetGoLiveDate?.split('T')[0] ?? '',
      });
    }
  }, [project, reset]);

  async function onSubmit(data: SettingsFormValues) {
    try {
      await updateMutation.mutateAsync({
        name: data.name,
        description: data.description,
        status: data.status as ProjectStatus,
        startDate: data.startDate || null,
        targetGoLiveDate: data.targetGoLiveDate || null,
      });
      toast({ title: 'Settings saved', description: 'Project settings have been updated.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    }
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(projectId ?? '');
      toast({ title: 'Project archived', description: 'The project has been archived.' });
      navigate(ROUTES.ORG_PROJECTS(orgId ?? ''));
    } catch {
      toast({ title: 'Error', description: 'Failed to archive project.', variant: 'destructive' });
    }
  }

  if (!project) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Project Settings</h1>
          <p className="text-muted-foreground mt-1">{project.name}</p>
        </div>
      </div>

      {/* General settings */}
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Update project details and status</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Project Name</Label>
              <Input id="name" {...register('name')} disabled={!isInternal} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={3}
                {...register('description')}
                disabled={!isInternal}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                defaultValue={project.status}
                onValueChange={(v) => setValue('status', v as ProjectStatus, { shouldDirty: true })}
                disabled={!isInternal}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Planning">Planning</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="OnHold">On Hold</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input id="startDate" type="date" {...register('startDate')} disabled={!isInternal} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetGoLiveDate">Target Go-Live</Label>
                <Input id="targetGoLiveDate" type="date" {...register('targetGoLiveDate')} disabled={!isInternal} />
              </div>
            </div>

            {isInternal && (
              <div className="flex justify-end">
                <Button type="submit" disabled={!isDirty || updateMutation.isPending}>
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Danger zone */}
      {isInternal && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>Irreversible and destructive actions</CardDescription>
          </CardHeader>
          <CardContent>
            <Separator className="mb-4" />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Archive Project</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Archive this project. Members will lose access.
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Archive
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to archive <strong>{project.name}</strong>?
              This will hide it from the active projects list.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Archiving...' : 'Archive Project'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
