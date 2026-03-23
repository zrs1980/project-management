import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@repo/types';
import type { Project, Milestone } from '@repo/types';

export interface DashboardStats {
  activeProjects: number;
  openTasks: number;
  upcomingMilestones: number;
  completedTasksThisWeek: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentProjects: Project[];
  upcomingMilestones: Milestone[];
  recentActivity: ActivityEntry[];
}

export interface ActivityEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  entityName: string;
  userId: string;
  userName: string;
  userAvatarUrl: string | null;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<DashboardData>>('/dashboard');
      return response.data.data;
    },
    staleTime: 60 * 1000, // 1 minute
  });
}
