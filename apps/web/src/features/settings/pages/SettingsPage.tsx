import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { User, Bell, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { INTERNAL_ROLES } from '@repo/types';
import { ROUTES } from '@/lib/constants';

const navItems = [
  { href: ROUTES.SETTINGS_PROFILE, label: 'Profile', icon: User },
  { href: ROUTES.SETTINGS_NOTIFICATIONS, label: 'Notifications', icon: Bell, requiresInternal: false },
  { href: ROUTES.SETTINGS_ORG, label: 'Organization', icon: Building2, requiresInternal: true },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const location = useLocation();
  const isInternal = user ? INTERNAL_ROLES.includes(user.role) : false;

  // Redirect /settings to /settings/profile
  if (location.pathname === ROUTES.SETTINGS) {
    return <Navigate to={ROUTES.SETTINGS_PROFILE} replace />;
  }

  const visibleItems = navItems.filter((item) => !item.requiresInternal || isInternal);

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Settings nav */}
      <nav className="md:w-48 flex-shrink-0">
        <ul className="space-y-1">
          {visibleItems.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <NavLink
                to={href}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Settings content */}
      <div className="flex-1 min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
