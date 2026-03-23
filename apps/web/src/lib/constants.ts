export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

export const APP_NAME = 'NetSuite Client Portal';

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  ACCEPT_INVITE: '/accept-invite',
  GOOGLE_CALLBACK: '/auth/google/callback',
  UNAUTHORIZED: '/unauthorized',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  DASHBOARD: '/dashboard',

  ORGS: '/orgs',
  ORG_DETAIL: (orgId: string) => `/orgs/${orgId}`,
  ORG_MEMBERS: (orgId: string) => `/orgs/${orgId}/members`,
  ORG_TEAMS: (orgId: string) => `/orgs/${orgId}/teams`,
  ORG_PROJECTS: (orgId: string) => `/orgs/${orgId}/projects`,
  ORG_PROJECT_NEW: (orgId: string) => `/orgs/${orgId}/projects/new`,
  ORG_PROJECT_DETAIL: (orgId: string, projectId: string) =>
    `/orgs/${orgId}/projects/${projectId}`,
  ORG_PROJECT_TASK: (orgId: string, projectId: string, taskId: string) =>
    `/orgs/${orgId}/projects/${projectId}/tasks/${taskId}`,
  ORG_PROJECT_FILES: (orgId: string, projectId: string) =>
    `/orgs/${orgId}/projects/${projectId}/files`,
  ORG_PROJECT_SETTINGS: (orgId: string, projectId: string) =>
    `/orgs/${orgId}/projects/${projectId}/settings`,

  NOTIFICATIONS: '/notifications',

  SETTINGS: '/settings',
  SETTINGS_PROFILE: '/settings/profile',
  SETTINGS_NOTIFICATIONS: '/settings/notifications',
  SETTINGS_ORG: '/settings/org',
} as const;
