import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, Project, ProjectStatus } from '@repo/types';

export interface CreateProjectDto {
  name: string;
  description?: string;
  startDate?: string;
  targetGoLiveDate?: string;
  useTemplate?: boolean;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string | null;
  targetGoLiveDate?: string | null;
}

export function useProjects(orgId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'projects'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Project[]>>(
        `/orgs/${orgId}/projects`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId),
  });
}

export function useCreateProject(orgId: string) {
  return useMutation({
    mutationFn: async (data: CreateProjectDto) => {
      const response = await apiClient.post<ApiResponse<Project>>(
        `/orgs/${orgId}/projects`,
        data
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateProject(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async (data: UpdateProjectDto) => {
      const response = await apiClient.patch<ApiResponse<Project>>(
        `/orgs/${orgId}/projects/${projectId}`,
        data
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'projects', projectId] });
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'projects'] });
    },
  });
}

export function useDeleteProject(orgId: string) {
  return useMutation({
    mutationFn: async (projectId: string) => {
      await apiClient.delete(`/orgs/${orgId}/projects/${projectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'projects'] });
    },
  });
}
