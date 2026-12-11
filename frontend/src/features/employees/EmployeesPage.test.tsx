import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import type { MockedResponse } from '@apollo/client/testing';
import { renderWithProviders, testViewer } from '@/test/renderWithProviders';
import { EmployeesQuery, OrganizationOptionsQuery } from '@/graphql/queries/employees';
import { P } from '@/utils/permissions';
import EmployeesPage from './EmployeesPage';

const employee = (id: string, first: string, last: string) => ({
  __typename: 'Employee',
  id,
  employeeNumber: `EMP-0000${id}`,
  fullName: `${first} ${last}`,
  firstName: first,
  lastName: last,
  email: `${first.toLowerCase()}@hrflow.example`,
  status: 'ACTIVE',
  employmentType: 'FULL_TIME',
  hireDate: '2024-03-01',
  department: { __typename: 'Department', id: '1', name: 'Engineering' },
  position: { __typename: 'Position', id: '2', title: 'React Developer' },
  location: { __typename: 'Location', id: '3', name: 'Washington HQ' },
  manager: { __typename: 'Employee', id: '9', fullName: 'Mateo Rodriguez' },
});

const mocks: MockedResponse[] = [
  {
    request: { query: OrganizationOptionsQuery },
    result: {
      data: {
        departments: [{ __typename: 'Department', id: '1', name: 'Engineering', code: 'ENG' }],
        positions: [],
        locations: [],
      },
    },
  },
  {
    request: { query: EmployeesQuery },
    variableMatcher: () => true,
    result: {
      data: {
        employees: {
          __typename: 'EmployeeConnection',
          total: 2,
          offset: 0,
          limit: 25,
          items: [employee('1', 'John', 'Smith'), employee('2', 'Emily', 'Davis')],
        },
      },
    },
  },
];

describe('EmployeesPage (Apollo integration)', () => {
  it('renders employees returned by the GraphQL API', async () => {
    renderWithProviders(<EmployeesPage />, { mocks, route: '/employees', path: '/employees' });
    expect(await screen.findByRole('link', { name: 'John Smith' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Emily Davis' })).toBeInTheDocument();
    expect(screen.getByText('2 employees match your filters')).toBeInTheDocument();
    expect(screen.getAllByText('Mateo Rodriguez')).toHaveLength(2);
  });

  it('shows the add button only to HR', async () => {
    const { unmount } = renderWithProviders(<EmployeesPage />, {
      mocks,
      route: '/employees',
      path: '/employees',
    });
    await screen.findByRole('link', { name: 'John Smith' });
    expect(screen.queryByRole('button', { name: 'Add employee' })).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<EmployeesPage />, {
      mocks,
      viewer: testViewer([P.manageEmployees]),
      route: '/employees',
      path: '/employees',
    });
    expect(await screen.findByRole('button', { name: 'Add employee' })).toBeInTheDocument();
  });
});
