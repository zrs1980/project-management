import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/api-client';
import { useToast } from '@/components/ui/use-toast';
import type { ApiResponse } from '@repo/types';
import { NotificationType } from '@repo/types';

interface NotificationPrefs {
  [key: string]: boolean;
}

const notificationLabels: Record<NotificationType, { title: string; description: string }> = {
  TASK_ASSIGNED: {
    title: 'Task Assigned',
    description: 'When a task is assigned to you',
  },
  TASK_COMMENTED: {
    title: 'Task Comments',
    description: 'When someone comments on a task you are involved in',
  },
  MILESTONE_REACHED: {
    title: 'Milestone Reached',
    description: 'When a project milestone is marked as complete',
  },
  MILESTONE_APPROVAL_REQUESTED: {
    title: 'Milestone Approval Required',
    description: 'When a milestone needs your sign-off',
  },
  INVITATION_SENT: {
    title: 'Invitations',
    description: 'When someone invites you to a project or organization',
  },
  PROJECT_MEMBER_ADDED: {
    title: 'Project Members',
    description: 'When a new member is added to your project',
  },
};

export default function NotificationPrefsPage() {
  const { toast } = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs>({});

  const { data } = useQuery({
    queryKey: ['notification-prefs'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<NotificationPrefs>>(
        '/users/me/notification-preferences'
      );
      return response.data.data;
    },
  });

  useEffect(() => {
    if (data) setPrefs(data);
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async (preferences: NotificationPrefs) => {
      await apiClient.put('/users/me/notification-preferences', preferences);
    },
    onSuccess: () => {
      toast({ title: 'Preferences saved' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to save preferences.', variant: 'destructive' });
    },
  });

  function togglePref(key: string) {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notification Preferences</h1>
        <p className="text-muted-foreground mt-1">
          Choose what notifications you want to receive
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4" />
            Email Notifications
          </CardTitle>
          <CardDescription>Manage which events trigger email notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-0">
          {(Object.entries(notificationLabels) as [NotificationType, { title: string; description: string }][]).map(
            ([type, { title, description }], idx, arr) => (
              <div key={type}>
                <div className="flex items-center justify-between py-4">
                  <div>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs[type] ?? true}
                    onClick={() => togglePref(type)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      (prefs[type] ?? true) ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${
                        (prefs[type] ?? true) ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                {idx < arr.length - 1 && <Separator />}
              </div>
            )
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={() => saveMutation.mutateAsync(prefs)}
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Preferences'}
        </Button>
      </div>
    </div>
  );
}
