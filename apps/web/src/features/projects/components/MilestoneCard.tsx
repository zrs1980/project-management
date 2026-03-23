import { format } from 'date-fns';
import { Flag, CheckCircle2, Clock, PenSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuthStore } from '@/stores/auth.store';
import { Role } from '@repo/types';
import type { Milestone } from '@repo/types';

interface MilestoneCardProps {
  milestone: Milestone;
  orgId: string;
  projectId: string;
  onSignOff?: (milestoneId: string) => void;
  isSigningOff?: boolean;
}

export function MilestoneCard({ milestone, onSignOff, isSigningOff }: MilestoneCardProps) {
  const { user } = useAuthStore();

  const isCompleted = Boolean(milestone.completedAt);
  const isSignedOff = Boolean(milestone.signedOffAt);
  const canSignOff =
    user?.role === Role.CUSTOMER_ADMIN &&
    milestone.requiresSignOff &&
    isCompleted &&
    !isSignedOff;

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
      <div
        className={`flex-shrink-0 mt-0.5 ${
          isSignedOff
            ? 'text-green-500'
            : isCompleted
            ? 'text-blue-500'
            : 'text-muted-foreground'
        }`}
      >
        {isSignedOff || isCompleted ? (
          <CheckCircle2 className="h-5 w-5" />
        ) : (
          <Flag className="h-5 w-5" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="font-medium text-sm truncate">{milestone.name}</p>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {isSignedOff ? (
              <Badge variant="success" className="text-xs">Signed Off</Badge>
            ) : isCompleted ? (
              <Badge variant="info" className="text-xs">Completed</Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">Pending</Badge>
            )}

            {canSignOff && onSignOff && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => onSignOff(milestone.id)}
                    disabled={isSigningOff}
                  >
                    <PenSquare className="h-3.5 w-3.5 mr-1" />
                    {isSigningOff ? 'Signing...' : 'Sign Off'}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Approve and sign off this milestone
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 mt-1">
          {milestone.dueDate && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {format(new Date(milestone.dueDate), 'MMM d, yyyy')}
            </span>
          )}
          {milestone.signedOffAt && (
            <span className="text-xs text-muted-foreground">
              Signed off {format(new Date(milestone.signedOffAt), 'MMM d')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
