import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MilestoneCard } from './MilestoneCard';
import { TaskCard } from '@/features/tasks/components/TaskCard';
import { TaskCreateModal } from '@/features/tasks/components/TaskCreateModal';
import type { PhaseWithMilestones } from '../hooks/useProject';
import type { Task } from '@repo/types';
import { useAuthStore } from '@/stores/auth.store';
import { INTERNAL_ROLES } from '@repo/types';
import { useSignOffMilestone } from '../hooks/useProject';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { useToast } from '@/components/ui/use-toast';

interface PhaseAccordionProps {
  phase: PhaseWithMilestones;
  orgId: string;
  projectId: string;
  defaultOpen?: boolean;
}

export function PhaseAccordion({ phase, orgId, projectId, defaultOpen = false }: PhaseAccordionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const { user } = useAuthStore();
  const signOffMutation = useSignOffMilestone(orgId, projectId);
  const { toast } = useToast();
  const isInternal = user ? INTERNAL_ROLES.includes(user.role) : false;

  const { data: tasks } = useTasks(phase.id);

  async function handleSignOff(milestoneId: string) {
    try {
      await signOffMutation.mutateAsync(milestoneId);
      toast({ title: 'Milestone signed off', description: 'Your approval has been recorded.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to sign off milestone.', variant: 'destructive' });
    }
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      {/* Phase header */}
      <button
        type="button"
        className="w-full flex items-center gap-3 px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-sm">{phase.name}</span>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Badge variant="secondary" className="text-xs">
                {tasks?.length ?? 0} tasks
              </Badge>
              <span className="text-xs text-muted-foreground">{phase.completionPercent}%</span>
            </div>
          </div>
          <div className="mt-1.5">
            <Progress value={phase.completionPercent} className="h-1" />
          </div>
        </div>
      </button>

      {/* Phase content */}
      {open && (
        <div className="p-4 space-y-4">
          {/* Milestones */}
          {phase.milestones.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Milestones
              </p>
              <div className="space-y-2">
                {phase.milestones.map((milestone) => (
                  <MilestoneCard
                    key={milestone.id}
                    milestone={milestone}
                    orgId={orgId}
                    projectId={projectId}
                    onSignOff={handleSignOff}
                    isSigningOff={signOffMutation.isPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Tasks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Tasks
              </p>
              {isInternal && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => setCreateTaskOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Task
                </Button>
              )}
            </div>

            {tasks && tasks.length > 0 ? (
              <div className="space-y-2">
                {tasks
                  .filter((task) => isInternal || !task.isInternal)
                  .map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      orgId={orgId}
                      projectId={projectId}
                    />
                  ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-2">No tasks in this phase yet.</p>
            )}
          </div>
        </div>
      )}

      <TaskCreateModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        phaseId={phase.id}
        orgId={orgId}
        projectId={projectId}
      />
    </div>
  );
}
