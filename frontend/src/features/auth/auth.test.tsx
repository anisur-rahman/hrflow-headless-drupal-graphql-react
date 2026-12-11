import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, testViewer } from '@/test/renderWithProviders';
import LoginPage from './LoginPage';
import { ProtectedRoute } from './ProtectedRoute';
import { Can } from './Can';
import { P } from '@/utils/permissions';

describe('LoginPage', () => {
  it('validates required fields before calling the API', async () => {
    renderWithProviders(<LoginPage />, { viewer: null, route: '/login', path: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your username.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  });
});

describe('ProtectedRoute', () => {
  it('redirects anonymous users', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>secret</p>
      </ProtectedRoute>,
      { viewer: null },
    );
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(screen.getByText('navigated')).toBeInTheDocument();
  });

  it('shows a 403 page without the permission', () => {
    renderWithProviders(
      <ProtectedRoute permission={[P.manageEmployees]}>
        <p>secret</p>
      </ProtectedRoute>,
    );
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  });

  it('renders children with the permission', () => {
    renderWithProviders(
      <ProtectedRoute permission={[P.manageEmployees]}>
        <p>secret</p>
      </ProtectedRoute>,
      { viewer: testViewer([P.manageEmployees]) },
    );
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
});

describe('Can', () => {
  it('hides content without permission', () => {
    renderWithProviders(
      <Can permission={P.manageDocuments} fallback={<span>no</span>}>
        <span>yes</span>
      </Can>,
    );
    expect(screen.getByText('no')).toBeInTheDocument();
  });
});
