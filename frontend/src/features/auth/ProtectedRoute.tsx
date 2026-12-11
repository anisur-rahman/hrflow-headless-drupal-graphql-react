import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Box, CircularProgress } from '@mui/material';
import type { Permission } from '@/utils/permissions';
import { ForbiddenPage } from '@/components/common/StatusPages';
import { useAuth } from '@/features/auth/useAuth';

interface ProtectedRouteProps {
  children: ReactNode;
  permission?: Permission[];
}

/**
 * Redirects anonymous users to /login and shows a 403 page when the viewer
 * lacks the permission. This is a usability layer: Drupal independently
 * authorizes every GraphQL operation.
 */
export function ProtectedRoute({ children, permission }: ProtectedRouteProps) {
  const { viewer, loading, can } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <Box
        sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}
        role="status"
        aria-label="Loading"
      >
        <CircularProgress />
      </Box>
    );
  }
  if (!viewer) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (permission && !can(...permission)) {
    return <ForbiddenPage />;
  }
  return <>{children}</>;
}
