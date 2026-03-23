import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, Project, Phase, Milestone, ProjectMember } from '@repo/types';
import type { Role } from '@repo/types';

export interface ProjectDetail extends Project {
  phases: PhaseWithMilestones[];
  members: ProjectMember[];
}

export interface PhaseWithMilestones extends Phase {
  milestones: Milestone[];
}

export function useProject(orgId: string, projectId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'projects', projectId],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<ProjectDetail>>(
        `/orgs/${orgId}/projects/${projectId}`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId) && Boolean(projectId),
  });
}

export function useProjectMembers(orgId: string, projectId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'projects', projectId, 'members'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<ProjectMember[]>>(
        `/orgs/${orgId}/projects/${projectId}/members`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId) && Boolean(projectId),
  });
}

export function useAddProjectMember(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: Role }) => {
      const response = await apiClient.post<ApiResponse<ProjectMember>>(
        `/orgs/${orgId}/projects/${projectId}/members`,
        { userId, role }
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['orgs', orgId, 'projects', projectId, 'members'],
      });
    },
  });
}

export function useRemoveProjectMember(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async (userId: string) => {
      await apiClient.delete(`/orgs/${orgId}/projects/${projectId}/members/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['orgs', orgId, 'projects', projectId, 'members'],
      });
    },
  });
}

export function useSignOffMilestone(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async (milestoneId: string) => {
      const response = await apiClient.post<ApiResponse<Milestone>>(
        `/orgs/${orgId}/projects/${projectId}/milestones/${milestoneId}/sign-off`
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['orgs', orgId, 'projects', projectId],
      });
    },
  });
}
