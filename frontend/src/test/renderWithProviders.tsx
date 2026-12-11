import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ThemeProvider } from '@mui/material';
import { buildTheme } from '@/theme/theme';
import { AuthContext, type AuthContextValue, type Viewer } from '@/features/auth/useAuth';
import type { Permission } from '@/utils/permissions';

export const testViewer = (permissions: Permission[] = [], roles: string[] = ['employee']): Viewer => ({
  id: '10',
  name: 'employee.demo',
  email: 'employee.demo@hrflow.example',
  roles,
  permissions,
  emailNotifications: true,
  unreadNotifications: 0,
  employee: {
    id: '42',
    fullName: 'Wei Nguyen',
    firstName: 'Wei',
    employeeNumber: 'EMP-00042',
    position: { title: 'Software Engineer' },
    department: { name: 'Engineering' },
  },
});

interface Options {
  mocks?: MockedResponse[];
  viewer?: Viewer | null;
  route?: string;
  path?: string;
}

/** Renders a component with theme, router, Apollo mocks and auth context. */
export function renderWithProviders(
  ui: ReactElement,
  { mocks = [], viewer = testViewer(), route = '/', path = '/' }: Options = {},
) {
  const auth: AuthContextValue = {
    viewer,
    loading: false,
    can: (...permissions) => !!viewer && permissions.some((p) => viewer.permissions.includes(p)),
    login: async () => undefined,
    logout: async () => undefined,
    refresh: async () => undefined,
  };
  return render(
    <ThemeProvider theme={buildTheme('light')}>
      <MockedProvider mocks={mocks}>
        <AuthContext.Provider value={auth}>
          <MemoryRouter initialEntries={[route]}>
            <Routes>
              <Route path={path} element={ui} />
              <Route path="*" element={<div>navigated</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </MockedProvider>
    </ThemeProvider>,
  );
}
