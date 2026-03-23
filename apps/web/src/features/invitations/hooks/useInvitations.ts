import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, InvitationToken, Role } from '@repo/types';

export interface CreateInvitationDto {
  email: string;
  role: Role;
  projectId?: string;
}

export function useInvitations(orgId: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'invitations'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<InvitationToken[]>>(
        `/orgs/${orgId}/invitations`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId),
  });
}

export function useCreateInvitation(orgId: string) {
  return useMutation({
    mutationFn: async (data: CreateInvitationDto) => {
      const response = await apiClient.post<ApiResponse<InvitationToken>>(
        `/orgs/${orgId}/invitations`,
        data
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'invitations'] });
    },
  });
}

export function useRevokeInvitation(orgId: string) {
  return useMutation({
    mutationFn: async (invitationId: string) => {
      await apiClient.delete(`/orgs/${orgId}/invitations/${invitationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgs', orgId, 'invitations'] });
    },
  });
}
