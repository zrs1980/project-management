import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, Comment } from '@repo/types';

export function useCreateComment(taskId: string) {
  return useMutation({
    mutationFn: async (body: string) => {
      const response = await apiClient.post<ApiResponse<Comment>>(
        `/tasks/${taskId}/comments`,
        { body }
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
    },
  });
}

export function useUpdateComment(taskId: string) {
  return useMutation({
    mutationFn: async ({ commentId, body }: { commentId: string; body: string }) => {
      const response = await apiClient.patch<ApiResponse<Comment>>(
        `/tasks/${taskId}/comments/${commentId}`,
        { body }
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
    },
  });
}

export function useDeleteComment(taskId: string) {
  return useMutation({
    mutationFn: async (commentId: string) => {
      await apiClient.delete(`/tasks/${taskId}/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
    },
  });
}
