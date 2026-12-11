import { useCallback, useMemo, type ReactNode } from 'react';
import { useApolloClient, useQuery } from '@apollo/client';
import { ViewerQuery } from '@/graphql/queries/viewer';
import { login as apiLogin, logout as apiLogout } from '@/services/auth';
import type { Permission } from '@/utils/permissions';
import { AuthContext, type AuthContextValue } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useApolloClient();
  const { data, loading, refetch } = useQuery(ViewerQuery, {
    fetchPolicy: 'network-only',
    nextFetchPolicy: 'cache-first',
  });
  const viewer = data?.viewer ?? null;

  const can = useCallback(
    (...permissions: Permission[]) => !!viewer && permissions.some((p) => viewer.permissions.includes(p)),
    [viewer],
  );

  const login = useCallback(
    async (name: string, password: string) => {
      await apiLogin(name, password);
      await client.resetStore();
    },
    [client],
  );

  const logout = useCallback(async () => {
    await apiLogout();
    await client.clearStore();
    await refetch();
  }, [client, refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({ viewer, loading: loading && !data, can, login, logout, refresh: refetch }),
    [viewer, loading, data, can, login, logout, refetch],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
