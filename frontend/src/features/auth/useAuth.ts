import { createContext, useContext } from 'react';
import type { ViewerQuery as ViewerQueryType } from '@/graphql/generated/graphql';
import type { Permission } from '@/utils/permissions';

export type Viewer = NonNullable<ViewerQueryType['viewer']>;

export interface AuthContextValue {
  viewer: Viewer | null;
  loading: boolean;
  /** UI hint only: Drupal enforces every permission server-side. */
  can: (...permissions: Permission[]) => boolean;
  login: (name: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<unknown>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return context;
}
