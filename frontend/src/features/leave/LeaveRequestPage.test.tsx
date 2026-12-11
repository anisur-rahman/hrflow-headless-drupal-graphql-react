import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MockedResponse } from '@apollo/client/testing';
import { renderWithProviders } from '@/test/renderWithProviders';
import { HolidaysQuery, LeaveOverviewQuery } from '@/graphql/queries/leave';
import { CreateLeaveRequestMutation } from '@/graphql/mutations';
import LeaveRequestPage from './LeaveRequestPage';

const balances = {
  request: { query: LeaveOverviewQuery },
  variableMatcher: () => true,
  maxUsageCount: 10,
  result: {
    data: {
      leaveRequests: { __typename: 'LeaveRequestConnection', total: 0, offset: 0, limit: 1, items: [] },
      leaveBalance: [
        {
          __typename: 'LeaveBalance',
          id: '1',
          leaveType: 'ANNUAL',
          year: 2027,
          entitled: 20,
          used: 0,
          pending: 0,
          available: 3,
        },
      ],
    },
  },
};
const holidays = {
  request: { query: HolidaysQuery },
  variableMatcher: () => true,
  maxUsageCount: 10,
  result: { data: { holidays: [{ __typename: 'Holiday', date: '2027-01-01', name: "New Year's Day" }] } },
};

describe('LeaveRequestPage', () => {
  it('shows working days, warns about insufficient balance and submits the mutation', async () => {
    let submitted = false;
    const create: MockedResponse = {
      request: {
        query: CreateLeaveRequestMutation,
        variables: {
          input: {
            leaveType: 'ANNUAL',
            startDate: '2027-01-11',
            endDate: '2027-01-15',
            reason: 'Family vacation',
          },
        },
      },
      result: () => {
        submitted = true;
        return {
          data: {
            createLeaveRequest: {
              __typename: 'LeaveRequestPayload',
              id: '1',
              status: 'PENDING',
              message: 'Leave request submitted successfully',
            },
          },
        };
      },
    };
    renderWithProviders(<LeaveRequestPage />, {
      mocks: [balances, holidays, balances, holidays, create],
      route: '/leave/new',
      path: '/leave/new',
    });

    await userEvent.type(screen.getByLabelText(/Start date/), '2027-01-11');
    await userEvent.type(screen.getByLabelText(/End date/), '2027-01-15');
    await userEvent.type(screen.getByLabelText('Reason (optional)'), 'Family vacation');
    expect(await screen.findByText(/5 working days requested/)).toBeInTheDocument();
    expect(await screen.findByText(/You only have 3 day\(s\) available/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    await waitFor(() => expect(submitted).toBe(true));
    expect(await screen.findByText('navigated')).toBeInTheDocument();
  });

  it('blocks submission when the end date is before the start date', async () => {
    renderWithProviders(<LeaveRequestPage />, {
      mocks: [balances, holidays],
      route: '/leave/new',
      path: '/leave/new',
    });
    await userEvent.type(screen.getByLabelText(/Start date/), '2027-01-15');
    await userEvent.type(screen.getByLabelText(/End date/), '2027-01-11');
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    expect(await screen.findByText('End date must be on or after the start date.')).toBeInTheDocument();
  });
});
