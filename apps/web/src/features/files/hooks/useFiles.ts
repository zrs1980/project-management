import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { ApiResponse } from '@repo/types';

export interface ProjectFile {
  id: string;
  projectId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string;
  folder: string | null;
  createdAt: string;
  uploadedBy: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
}

export function useFiles(orgId: string, projectId: string, folder?: string) {
  return useQuery({
    queryKey: ['orgs', orgId, 'projects', projectId, 'files', folder],
    queryFn: async () => {
      const params = folder ? `?folder=${encodeURIComponent(folder)}` : '';
      const response = await apiClient.get<ApiResponse<ProjectFile[]>>(
        `/orgs/${orgId}/projects/${projectId}/files${params}`
      );
      return response.data.data;
    },
    enabled: Boolean(orgId) && Boolean(projectId),
  });
}

export function useUploadFile(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async ({ file, folder }: { file: File; folder?: string }) => {
      const formData = new FormData();
      formData.append('file', file);
      if (folder) formData.append('folder', folder);

      const response = await apiClient.post<ApiResponse<ProjectFile>>(
        `/orgs/${orgId}/projects/${projectId}/files`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return response.data.data;
    },
    onSuccess: (_, { folder }) => {
      queryClient.invalidateQueries({
        queryKey: ['orgs', orgId, 'projects', projectId, 'files', folder],
      });
    },
  });
}

export function useFileDownloadUrl(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async (fileId: string) => {
      const response = await apiClient.get<ApiResponse<{ url: string }>>(
        `/orgs/${orgId}/projects/${projectId}/files/${fileId}/download`
      );
      return response.data.data.url;
    },
  });
}

export function useDeleteFile(orgId: string, projectId: string) {
  return useMutation({
    mutationFn: async (fileId: string) => {
      await apiClient.delete(`/orgs/${orgId}/projects/${projectId}/files/${fileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['orgs', orgId, 'projects', projectId, 'files'],
      });
    },
  });
}
