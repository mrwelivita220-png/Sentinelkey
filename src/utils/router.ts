import type { NavSectionId } from '../types/security';

export type AppRoutePath =
  | '/'
  | '/demo'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/verify-email'
  | '/app'
  | '/app/passwords'
  | '/app/generator'
  | '/app/accounts'
  | '/app/risk-lab'
  | '/app/copilot'
  | '/app/education'
  | '/app/settings';

const SECTION_TO_PATH: Record<NavSectionId, AppRoutePath> = {
  overview: '/app',
  analyzer: '/app/passwords',
  generator: '/app/generator',
  accounts: '/app/accounts',
  'risk-lab': '/app/risk-lab',
  copilot: '/app/copilot',
  education: '/app/education',
  settings: '/app/settings',
};

const PATH_TO_SECTION: Partial<Record<AppRoutePath, NavSectionId>> = {
  '/app': 'overview',
  '/app/passwords': 'analyzer',
  '/app/generator': 'generator',
  '/app/accounts': 'accounts',
  '/app/risk-lab': 'risk-lab',
  '/app/copilot': 'copilot',
  '/app/education': 'education',
  '/app/settings': 'settings',
};

export function normalizeRoute(pathname: string): AppRoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
    case '/demo':
    case '/login':
    case '/register':
    case '/forgot-password':
    case '/verify-email':
    case '/app':
    case '/app/passwords':
    case '/app/generator':
    case '/app/accounts':
    case '/app/risk-lab':
    case '/app/copilot':
    case '/app/education':
    case '/app/settings':
      return clean;
    default:
      if (clean.startsWith('/app/')) return '/app';
      return '/';
  }
}

export function isProtectedRoute(route: AppRoutePath): boolean {
  return route === '/app' || route.startsWith('/app/');
}

export function isAuthRoute(route: AppRoutePath): boolean {
  return route === '/login' || route === '/register' || route === '/forgot-password';
}

export function getSectionFromRoute(route: AppRoutePath): NavSectionId {
  return PATH_TO_SECTION[route] ?? 'overview';
}

export function getPathFromSection(section: NavSectionId): AppRoutePath {
  return SECTION_TO_PATH[section];
}
