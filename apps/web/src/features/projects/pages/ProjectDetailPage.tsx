import { useParams, Link } from 'react-router-dom';
import { CalendarDays, Users, Settings, FileText, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProject, useProjectMembers } from '../hooks/useProject';
import { PhaseAccordion } from '../components/PhaseAccordion';
import { ROUTES } from '@/lib/constants';
import { useNavigate } from 'react-router-dom';
import type { ProjectStatus } from '@repo/types';

const statusVariant: Record<ProjectStatus, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info'> = {
  Planning: 'secondary',
  Active: 'info',
  OnHold: 'warning',
  Completed: 'success',
  Archived: 'outline',
};

function getInitials(name: string): string {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function ProjectDetailPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const navigate = useNavigate();
  const { data: project, isLoading } = useProject(orgId ?? '', projectId ?? '');
  const { data: members } = useProjectMembers(orgId ?? '', projectId ?? '');

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Project not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    );
  }

  const overallProgress = project.phases.length > 0
    ? Math.round(
        project.phases.reduce((sum, p) => sum + p.completionPercent, 0) / project.phases.length
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="mt-1 flex-shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold truncate">{project.name}</h1>
            <Badge variant={statusVariant[project.status]}>{project.status}</Badge>
          </div>

          {project.description && (
            <p className="text-muted-foreground text-sm mt-1">{project.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 mt-3">
            {project.targetGoLiveDate && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarDays className="h-4 w-4" />
                Go-live: {format(new Date(project.targetGoLiveDate), 'MMM d, yyyy')}
              </span>
            )}
            {project.startDate && (
              <span className="text-sm text-muted-foreground">
                Started: {format(new Date(project.startDate), 'MMM d, yyyy')}
              </span>
            )}
          </div>

          {/* Overall progress */}
          <div className="flex items-center gap-3 mt-4 max-w-md">
            <Progress value={overallProgress} className="flex-1 h-2" />
            <span className="text-sm font-medium text-muted-foreground w-10 text-right">
              {overallProgress}%
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="phases">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="phases">Phases & Tasks</TabsTrigger>
          <TabsTrigger value="files">
            <Link to={ROUTES.ORG_PROJECT_FILES(orgId ?? '', projectId ?? '')} className="flex items-center">
              <FileText className="mr-1.5 h-3.5 w-3.5" />
              Files
            </Link>
          </TabsTrigger>
          <TabsTrigger value="members">
            <Users className="mr-1.5 h-3.5 w-3.5" />
            Members
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Link to={ROUTES.ORG_PROJECT_SETTINGS(orgId ?? '', projectId ?? '')} className="flex items-center">
              <Settings className="mr-1.5 h-3.5 w-3.5" />
              Settings
            </Link>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="phases" className="mt-4 space-y-3">
          {project.phases.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                No phases configured for this project.
              </CardContent>
            </Card>
          ) : (
            project.phases.map((phase, idx) => (
              <PhaseAccordion
                key={phase.id}
                phase={phase}
                orgId={orgId ?? ''}
                projectId={projectId ?? ''}
                defaultOpen={idx === 0}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="members" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {members && members.length > 0 ? (
                <div className="space-y-3">
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={member.user?.avatarUrl ?? undefined} />
                          <AvatarFallback className="text-xs">
                            {member.user ? getInitials(member.user.name) : '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{member.user?.name ?? 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{member.user?.email}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {member.role.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-6">No project members found.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
