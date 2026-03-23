import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, Team, TeamMember } from '@repo/types';

export function useTeams(orgId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'teams'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Team[]>>(`/orgs/${orgId}/teams`);
      return response.data.data;
    },
    enabled: Boolean(orgId),
  });
}

export function useTeam(orgId: string, teamId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'teams', teamId],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Team>>(`/orgs/${orgId}/teams/${teamId}`);
      return response.data.data;
    },
    enabled: Boolean(orgId) && Boolean(teamId),
  });
}

export function useTeamMembers(orgId: string, teamId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'teams', teamId, 'members'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<TeamMember[]>>(
        `/orgs/${orgId}/teams/${teamId}/members`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId) && Boolean(teamId),
  });
}

export function useCreateTeam(orgId: string) {
  return useMutation({
    mutationFn: async (name: string) => {
      const response = await apiClient.post<ApiResponse<Team>>(`/orgs/${orgId}/teams`, { name });
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'teams'] });
    },
  });
}

export function useDeleteTeam(orgId: string) {
  return useMutation({
    mutationFn: async (teamId: string) => {
      await apiClient.delete(`/orgs/${orgId}/teams/${teamId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'teams'] });
    },
  });
}

export function useAddTeamMember(orgId: string, teamId: string) {
  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiClient.post<ApiResponse<TeamMember>>(
        `/orgs/${orgId}/teams/${teamId}/members`,
        { userId }
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'teams', teamId, 'members'] });
    },
  });
}

export function useRemoveTeamMember(orgId: string, teamId: string) {
  return useMutation({
    mutationFn: async (userId: string) => {
      await apiClient.delete(`/orgs/${orgId}/teams/${teamId}/members/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'teams', teamId, 'members'] });
    },
  });
}
