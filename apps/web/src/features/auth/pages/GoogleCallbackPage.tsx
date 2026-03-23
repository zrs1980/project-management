import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { ROUTES } from '@/lib/constants';
import { apiClient } from '@/lib/api-client';
import type { ApiResponse, User } from '@repo/types';

export default function GoogleCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    async function handleCallback() {
      const token = searchParams.get('token');
      const error = searchParams.get('error');

      if (error) {
        navigate(`${ROUTES.LOGIN}?error=${encodeURIComponent(error)}`, { replace: true });
        return;
      }

      if (!token) {
        navigate(ROUTES.LOGIN, { replace: true });
        return;
      }

      try {
        // Fetch user profile with the token
        const response = await apiClient.get<ApiResponse<{ user: User; accessToken: string }>>(
          '/auth/me',
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setAuth(response.data.data.user, token);
        navigate(ROUTES.DASHBOARD, { replace: true });
      } catch {
        navigate(ROUTES.LOGIN, { replace: true });
      }
    }

    handleCallback();
  }, [searchParams, navigate, setAuth]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        <p className="mt-4 text-muted-foreground">Completing sign in...</p>
      </div>
    </div>
  );
}
