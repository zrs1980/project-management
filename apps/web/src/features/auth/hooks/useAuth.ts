import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth.store';
import { queryClient } from '@/lib/query-client';
import type { User, LoginDto, AuthTokens } from '@repo/types';
import type { ApiResponse } from '@repo/types';

interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export function useLogin() {
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: async (data: LoginDto) => {
      const response = await apiClient.post<ApiResponse<LoginResponse>>('/auth/login', data);
      return response.data.data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
    },
  });
}

export function useLogout() {
  const { clearAuth } = useAuthStore();

  return useMutation({
    mutationFn: async () => {
      try {
        await apiClient.post('/auth/logout');
      } catch {
        // Proceed with client-side logout even if server call fails
      }
    },
    onSettled: () => {
      clearAuth();
      queryClient.clear();
    },
  });
}

export function useCurrentUser() {
  const { isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<User>>('/auth/me');
      return response.data.data;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useRefreshToken() {
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<ApiResponse<LoginResponse>>('/auth/refresh');
      return response.data.data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) => {
      await apiClient.post('/auth/forgot-password', { email });
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (data: { token: string; password: string }) => {
      await apiClient.post('/auth/reset-password', data);
    },
  });
}

export function useAcceptInvitation() {
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: async (data: {
      token: string;
      password?: string;
      googleToken?: string;
    }) => {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(
        `/auth/invitations/${data.token}/accept`,
        { password: data.password, googleToken: data.googleToken }
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
    },
  });
}
