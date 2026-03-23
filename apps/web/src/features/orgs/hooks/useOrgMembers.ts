import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, OrganizationMember } from '@repo/types';
import type { Role } from '@repo/types';

export function useOrgMembers(orgId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'members'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<OrganizationMember[]>>(
        `/orgs/${orgId}/members`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId),
  });
}

export function useRemoveOrgMember(orgId: string) {
  return useMutation({
    mutationFn: async (userId: string) => {
      await apiClient.delete(`/orgs/${orgId}/members/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'members'] });
    },
  });
}

export function useUpdateOrgMemberRole(orgId: string) {
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: Role }) => {
      const response = await apiClient.patch<ApiResponse<OrganizationMember>>(
        `/orgs/${orgId}/members/${userId}`,
        { role }
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'members'] });
    },
  });
}
