import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/layout/AppShell';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { RoleGuard } from '@/components/guards/RoleGuard';
import { ROUTES } from '@/lib/constants';
import { Role, INTERNAL_ROLES as INTERNAL_ROLE_LIST } from '@repo/types';
import { useNotificationSocket } from '@/features/notifications/hooks/useNotifications';

// ── Lazy-loaded page components ────────────────────────────────────────────

// Auth
const LoginPage = React.lazy(() => import('@/features/auth/pages/LoginPage'));
const AcceptInvitePage = React.lazy(() => import('@/features/auth/pages/AcceptInvitePage'));
const GoogleCallbackPage = React.lazy(() => import('@/features/auth/pages/GoogleCallbackPage'));
const ForgotPasswordPage = React.lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = React.lazy(() => import('@/features/auth/pages/ResetPasswordPage'));

// Dashboard
const DashboardPage = React.lazy(() => import('@/features/dashboard/pages/DashboardPage'));

// Orgs
const OrgListPage = React.lazy(() => import('@/features/orgs/pages/OrgListPage'));
const OrgDetailPage = React.lazy(() => import('@/features/orgs/pages/OrgDetailPage'));
const OrgMembersPage = React.lazy(() => import('@/features/orgs/pages/OrgMembersPage'));

// Teams
const TeamListPage = React.lazy(() => import('@/features/teams/pages/TeamListPage'));
const TeamDetailPage = React.lazy(() => import('@/features/teams/pages/TeamDetailPage'));

// Projects
const ProjectsPage = React.lazy(() => import('@/features/projects/pages/ProjectsPage'));
const ProjectCreatePage = React.lazy(() => import('@/features/projects/pages/ProjectCreatePage'));
const ProjectDetailPage = React.lazy(() => import('@/features/projects/pages/ProjectDetailPage'));
const ProjectSettingsPage = React.lazy(() => import('@/features/projects/pages/ProjectSettingsPage'));

// Tasks
const TaskDetailPage = React.lazy(() => import('@/features/tasks/pages/TaskDetailPage'));

// Files
const FileLibraryPage = React.lazy(() => import('@/features/files/pages/FileLibraryPage'));

// Notifications
const NotificationsPage = React.lazy(() => import('@/features/notifications/pages/NotificationsPage'));

// Settings
const SettingsPage = React.lazy(() => import('@/features/settings/pages/SettingsPage'));
const ProfilePage = React.lazy(() => import('@/features/settings/pages/ProfilePage'));
const NotificationPrefsPage = React.lazy(() => import('@/features/settings/pages/NotificationPrefsPage'));
const OrgSettingsPage = React.lazy(() => import('@/features/settings/pages/OrgSettingsPage'));

// ── Page loading fallback ──────────────────────────────────────────────────

function PageLoader() {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center">
      <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

// ── Simple public page stubs ───────────────────────────────────────────────

function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">Access Denied</h1>
        <p className="text-muted-foreground">You don't have permission to view this page.</p>
        <a href={ROUTES.DASHBOARD} className="text-primary hover:underline mt-4 inline-block">
          Go to Dashboard
        </a>
      </div>
    </div>
  );
}

// Re-export for use in route guards
const INTERNAL_ROLES = INTERNAL_ROLE_LIST;

// ── Root App component ─────────────────────────────────────────────────────

function AppWithSocket() {
  useNotificationSocket();
  return null;
}

export default function App() {
  return (
    <TooltipProvider>
      <AppWithSocket />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ── Public routes ─────────────────────────────── */}
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.ACCEPT_INVITE} element={<AcceptInvitePage />} />
          <Route path={ROUTES.GOOGLE_CALLBACK} element={<GoogleCallbackPage />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
          <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />

          {/* ── Protected routes ──────────────────────────── */}
          <Route
            element={
              <AuthGuard>
                <AppShell />
              </AuthGuard>
            }
          >
            {/* Root → dashboard */}
            <Route index element={<Navigate to={ROUTES.DASHBOARD} replace />} />

            {/* Dashboard */}
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />

            {/* Orgs – internal only */}
            <Route
              path={ROUTES.ORGS}
              element={
                <RoleGuard allowedRoles={INTERNAL_ROLES}>
                  <OrgListPage />
                </RoleGuard>
              }
            />
            <Route path="/orgs/:orgId" element={<OrgDetailPage />} />
            <Route path="/orgs/:orgId/members" element={<OrgMembersPage />} />

            {/* Teams */}
            <Route path="/orgs/:orgId/teams" element={<TeamListPage />} />
            <Route path="/orgs/:orgId/teams/:teamId" element={<TeamDetailPage />} />

            {/* Projects */}
            <Route path="/orgs/:orgId/projects" element={<ProjectsPage />} />
            <Route path="/orgs/:orgId/projects/new" element={<ProjectCreatePage />} />
            <Route path="/orgs/:orgId/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/orgs/:orgId/projects/:projectId/settings" element={<ProjectSettingsPage />} />

            {/* Tasks */}
            <Route
              path="/orgs/:orgId/projects/:projectId/tasks/:taskId"
              element={<TaskDetailPage />}
            />

            {/* Files */}
            <Route
              path="/orgs/:orgId/projects/:projectId/files"
              element={<FileLibraryPage />}
            />

            {/* Notifications */}
            <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />

            {/* Settings */}
            <Route path={ROUTES.SETTINGS} element={<SettingsPage />}>
              <Route index element={<Navigate to={ROUTES.SETTINGS_PROFILE} replace />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="notifications" element={<NotificationPrefsPage />} />
              <Route
                path="org"
                element={
                  <RoleGuard allowedRoles={[Role.SUPER_ADMIN, Role.INTERNAL_ADMIN]}>
                    <OrgSettingsPage />
                  </RoleGuard>
                }
              />
            </Route>
          </Route>

          {/* 404 fallback */}
          <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
        </Routes>
      </Suspense>
    </TooltipProvider>
  );
}
