import React, { useEffect } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useNavigate,
} from '@tanstack/react-router';
import { useInventory } from './context/InventoryContext';
import { Button } from './components/ui/button';
import { AuthScreen } from './feature/authentication/AuthScreen';
import { InventoryWorkspace, WorkspaceView } from './feature/inventory/InventoryWorkspace';

const RouteGuard: React.FC<{ view: WorkspaceView }> = ({ view }) => {
  const { currentUser, authReady, workspace, workspaceReady, inventoryReady, workspaceError } = useInventory();
  const navigate = useNavigate();

  useEffect(() => {
    if (authReady && !currentUser) navigate({ to: '/', replace: true });
  }, [authReady, currentUser, navigate]);

  if (!authReady || !workspaceReady || (workspace && !inventoryReady)) return <AuthLoading />;
  if (currentUser && !workspace) return <WorkspaceLoadError message={workspaceError} />;
  return currentUser ? <InventoryWorkspace view={view} /> : null;
};

const LoginRoute: React.FC = () => {
  const { currentUser, authReady } = useInventory();
  const navigate = useNavigate();

  useEffect(() => {
    if (authReady && currentUser) navigate({ to: '/inventory', replace: true });
  }, [authReady, currentUser, navigate]);

  if (!authReady) return <AuthLoading />;
  return currentUser ? null : <AuthScreen />;
};

const AuthLoading: React.FC = () => <main className="flex min-h-screen items-center justify-center bg-[#EDEFEA] text-sm text-[#52645A]">Checking your session…</main>;

const WorkspaceLoadError: React.FC<{ message: string }> = ({ message }) => {
  const { logout } = useInventory();
  return <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#EDEFEA] px-6 text-center text-sm text-[#52645A]"><p>{message || 'Unable to load your workspace.'}</p><Button type="button" variant="outline" onClick={() => void logout()}>Sign out and try again</Button></main>;
};

const rootRoute = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: () => <p className="p-6 text-sm text-[#344054]">Page not found.</p>,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: LoginRoute,
});

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'inventory',
  component: () => <RouteGuard view="inventory" />,
});

const movementsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'movements',
  component: () => <RouteGuard view="movements" />,
});

const reportsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'reports',
  component: () => <RouteGuard view="reports" />,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'settings',
  component: () => <RouteGuard view="settings" />,
});

const teamAccessRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'team-access',
  component: () => <RouteGuard view="team-access" />,
});

const routeTree = rootRoute.addChildren([loginRoute, inventoryRoute, movementsRoute, reportsRoute, teamAccessRoute, settingsRoute]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
