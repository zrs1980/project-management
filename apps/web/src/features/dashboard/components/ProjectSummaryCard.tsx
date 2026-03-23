import { Link } from 'react-router-dom';
import { CalendarDays, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';
import type { Project } from '@repo/types';

interface ProjectSummaryCardProps {
  project: Project;
  orgName?: string;
  completionPercent?: number;
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info'> = {
  Planning: 'secondary',
  Active: 'info',
  OnHold: 'warning',
  Completed: 'success',
  Archived: 'outline',
};

export function ProjectSummaryCard({ project, orgName, completionPercent = 0 }: ProjectSummaryCardProps) {
  return (
    <Card className="flex flex-col hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-sm leading-tight truncate">{project.name}</h3>
            {orgName && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{orgName}</p>
            )}
          </div>
          <Badge variant={statusVariant[project.status] ?? 'secondary'} className="flex-shrink-0 text-xs">
            {project.status}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 flex-1">
        {project.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{project.description}</p>
        )}

        {/* Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Progress</span>
            <span>{completionPercent}%</span>
          </div>
          <Progress value={completionPercent} className="h-1.5" />
        </div>

        {/* Go-live date */}
        {project.targetGoLiveDate && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5 flex-shrink-0" />
            <span>Go-live: {format(new Date(project.targetGoLiveDate), 'MMM d, yyyy')}</span>
          </div>
        )}

        {/* View link */}
        <div className="mt-auto pt-2">
          <Button variant="ghost" size="sm" className="w-full justify-between text-xs h-8" asChild>
            <Link to={ROUTES.ORG_PROJECT_DETAIL(project.organizationId, project.id)}>
              View project
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
