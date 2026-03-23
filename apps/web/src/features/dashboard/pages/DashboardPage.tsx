import React from 'react';
import { FolderOpen, CheckSquare, Flag, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/stores/auth.store';
import { useDashboard } from '../hooks/useDashboard';
import { ProjectSummaryCard } from '../components/ProjectSummaryCard';
import { ActivityFeed } from '../components/ActivityFeed';

function StatCard({
  title,
  value,
  icon: Icon,
  isLoading,
  description,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  isLoading?: boolean;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <>
            <div className="text-2xl font-bold">{value}</div>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useDashboard();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, {user?.name.split(' ')[0]}
        </h1>
        <p className="text-muted-foreground mt-1">
          Here's what's happening across your projects.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Active Projects"
          value={data?.stats.activeProjects ?? 0}
          icon={FolderOpen}
          isLoading={isLoading}
          description="Currently in progress"
        />
        <StatCard
          title="Open Tasks"
          value={data?.stats.openTasks ?? 0}
          icon={CheckSquare}
          isLoading={isLoading}
          description="Across all projects"
        />
        <StatCard
          title="Upcoming Milestones"
          value={data?.stats.upcomingMilestones ?? 0}
          icon={Flag}
          isLoading={isLoading}
          description="Due in next 30 days"
        />
        <StatCard
          title="Completed This Week"
          value={data?.stats.completedTasksThisWeek ?? 0}
          icon={TrendingUp}
          isLoading={isLoading}
          description="Tasks completed"
        />
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Projects grid */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">My Projects</h2>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader className="pb-3">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3 w-1/3 mt-1" />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-2 w-full" />
                    <Skeleton className="h-3 w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : data?.recentProjects && data.recentProjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.recentProjects.map((project) => (
                <ProjectSummaryCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-10 text-center">
                <FolderOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No active projects found.</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Activity feed */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Recent Activity</h2>
          <Card>
            <CardContent className="pt-6">
              <ActivityFeed
                activities={data?.recentActivity ?? []}
                isLoading={isLoading}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
