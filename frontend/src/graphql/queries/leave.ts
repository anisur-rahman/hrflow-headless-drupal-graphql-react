import { graphql } from '../generated';

export const LeaveOverviewQuery = graphql(`
  query LeaveOverview($filter: LeaveFilter, $offset: Int, $limit: Int, $year: Int) {
    leaveRequests(filter: $filter, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        ...LeaveRequestFields
      }
    }
    leaveBalance(year: $year) {
      id
      leaveType
      year
      entitled
      used
      pending
      available
    }
  }
`);

export const TeamCalendarQuery = graphql(`
  query TeamCalendar($from: String!, $to: String!, $year: Int) {
    teamCalendar(from: $from, to: $to) {
      id
      leaveType
      status
      startDate
      endDate
      days
      employee {
        id
        fullName
      }
    }
    holidays(year: $year) {
      date
      name
    }
  }
`);

export const HolidaysQuery = graphql(`
  query Holidays($year: Int) {
    holidays(year: $year) {
      date
      name
    }
  }
`);
