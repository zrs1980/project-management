import { useLocation, Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BreadcrumbSegment {
  label: string;
  href: string;
}

function buildBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  const segments = pathname.split('/').filter(Boolean);
  const crumbs: BreadcrumbSegment[] = [];

  const labelMap: Record<string, string> = {
    dashboard: 'Dashboard',
    orgs: 'Organizations',
    members: 'Members',
    teams: 'Teams',
    projects: 'Projects',
    new: 'New',
    files: 'Files',
    settings: 'Settings',
    notifications: 'Notifications',
    profile: 'Profile',
    tasks: 'Tasks',
  };

  let builtPath = '';
  for (const segment of segments) {
    builtPath += `/${segment}`;
    // Skip UUID-like segments for display but keep for path
    const isId = /^[0-9a-f-]{36}$/i.test(segment);
    if (!isId) {
      crumbs.push({
        label: labelMap[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1),
        href: builtPath,
      });
    }
  }

  return crumbs;
}

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const crumbs = buildBreadcrumbs(pathname);

  if (crumbs.length <= 1) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center text-sm text-muted-foreground">
      <Link
        to="/dashboard"
        className="flex items-center hover:text-foreground transition-colors"
        aria-label="Home"
      >
        <Home className="h-4 w-4" />
      </Link>
      {crumbs.map((crumb, idx) => (
        <span key={crumb.href} className="flex items-center">
          <ChevronRight className="mx-1 h-4 w-4 flex-shrink-0" />
          {idx === crumbs.length - 1 ? (
            <span className={cn('font-medium text-foreground')}>{crumb.label}</span>
          ) : (
            <Link
              to={crumb.href}
              className="hover:text-foreground transition-colors"
            >
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
