import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse, Task, TaskStatus, TaskPriority } from '@repo/types';

export interface CreateTaskDto {
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate?: string;
  assigneeIds?: string[];
  isInternal?: boolean;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  isInternal?: boolean;
}

export function useTasks(phaseId: string) {
  return useQuery({
    queryKey: ['phases', phaseId, 'tasks'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Task[]>>(
        `/phases/${phaseId}/tasks`
      );
      return response.data.data;
    },
    enabled: Boolean(phaseId),
  });
}

export function useCreateTask(phaseId: string) {
  return useMutation({
    mutationFn: async (data: CreateTaskDto) => {
      const response = await apiClient.post<ApiResponse<Task>>(
        `/phases/${phaseId}/tasks`,
        data
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['phases', phaseId, 'tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateTask(taskId: string, phaseId?: string) {
  return useMutation({
    mutationFn: async (data: UpdateTaskDto) => {
      const response = await apiClient.patch<ApiResponse<Task>>(`/tasks/${taskId}`, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      if (phaseId) {
        queryClient.invalidateQueries({ queryKey: ['phases', phaseId, 'tasks'] });
      }
    },
  });
}

export function useDeleteTask(taskId: string, phaseId?: string) {
  return useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/tasks/${taskId}`);
    },
    onSuccess: () => {
      if (phaseId) {
        queryClient.invalidateQueries({ queryKey: ['phases', phaseId, 'tasks'] });
      }
    },
  });
}
