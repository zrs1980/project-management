import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ApiResponse, Task, Comment, Attachment } from '@repo/types';

export interface TaskDetail extends Task {
  comments: Comment[];
  attachments: Attachment[];
}

export function useTask(taskId: string) {
  return useQuery({
    queryKey: ['tasks', taskId],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<TaskDetail>>(`/tasks/${taskId}`);
      return response.data.data;
    },
    enabled: Boolean(taskId),
  });
}
