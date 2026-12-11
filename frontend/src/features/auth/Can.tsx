import type { ReactNode } from 'react';
import type { Permission } from '@/utils/permissions';
import { useAuth } from '@/features/auth/useAuth';

interface CanProps {
  /** Renders children when the viewer has any of these permissions. */
  permission: Permission | Permission[];
  children: ReactNode;
  fallback?: ReactNode;
}

/** Permission-aware rendering (UX only; the API enforces access). */
export function Can({ permission, children, fallback = null }: CanProps) {
  const { can } = useAuth();
  const list = Array.isArray(permission) ? permission : [permission];
  return <>{can(...list) ? children : fallback}</>;
}
