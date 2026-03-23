import { useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { apiClient } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth.store';
import type { ApiResponse, Notification } from '@repo/types';

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<Notification[]>>('/notifications');
      return response.data.data;
    },
  });
}

export function useUnreadCount() {
  const { data: notifications } = useNotifications();
  return notifications?.filter((n) => !n.isRead).length ?? 0;
}

export function useMarkNotificationRead() {
  return useMutation({
    mutationFn: async (notificationId: string) => {
      await apiClient.patch(`/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/notifications/mark-all-read');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

let socketInstance: ReturnType<typeof io> | null = null;

export function useNotificationSocket() {
  const { accessToken } = useAuthStore();

  useEffect(() => {
    if (!accessToken) return;

    const apiUrl = import.meta.env.VITE_API_URL?.replace('/api/v1', '') ?? 'http://localhost:3000';

    socketInstance = io(apiUrl, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socketInstance.on('notification:new', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    return () => {
      socketInstance?.disconnect();
      socketInstance = null;
    };
  }, [accessToken]);
}
