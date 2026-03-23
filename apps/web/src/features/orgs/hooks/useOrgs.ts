import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, Organization, CreateOrgDto, UpdateOrgDto } from '@repo/types';

export function useOrgs() {
  return useQuery({
    queryKey: ['orgs'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Organization[]>>('/orgs');
      return response.data.data;
    },
  });
}

export function useOrg(orgId: string) {
  return useQuery({
    queryKey: ['orgs', orgId],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Organization>>(`/orgs/${orgId}`);
      return response.data.data;
    },
    enabled: Boolean(orgId),
  });
}

export function useCreateOrg() {
  return useMutation({
    mutationFn: async (data: CreateOrgDto) => {
      const response = await apiClient.post<ApiResponse<Organization>>('/orgs', data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs'] });
    },
  });
}

export function useUpdateOrg(orgId: string) {
  return useMutation({
    mutationFn: async (data: UpdateOrgDto) => {
      const response = await apiClient.patch<ApiResponse<Organization>>(`/orgs/${orgId}`, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId] });
      queryClient.invalidateQueries({ queryKey: ['orgs'] });
    },
  });
}

export function useDeleteOrg() {
  return useMutation({
    mutationFn: async (orgId: string) => {
      await apiClient.delete(`/orgs/${orgId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs'] });
    },
  });
}
