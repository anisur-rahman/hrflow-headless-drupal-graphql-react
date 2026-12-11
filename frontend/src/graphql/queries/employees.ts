import { graphql } from '../generated';

export const EmployeesQuery = graphql(`
  query Employees(
    $filter: EmployeeFilter
    $sort: EmployeeSortField
    $direction: SortDirection
    $offset: Int
    $limit: Int
  ) {
    employees(filter: $filter, sort: $sort, direction: $direction, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        ...EmployeeSummary
        manager {
          id
          fullName
        }
      }
    }
  }
`);

export const EmployeeQuery = graphql(`
  query Employee($id: ID!) {
    employee(id: $id) {
      ...EmployeeSummary
      phone
      dateOfBirth
      gender
      salary
      terminationDate
      hasAccount
      canEdit
      canViewSensitive
      manager {
        id
        fullName
        position {
          title
        }
      }
      directReports {
        id
        fullName
        position {
          title
        }
      }
      history {
        id
        changeType
        effectiveDate
        description
      }
    }
  }
`);

export const OrganizationOptionsQuery = graphql(`
  query OrganizationOptions {
    departments {
      id
      name
      code
    }
    positions {
      id
      title
      department {
        id
      }
    }
    locations {
      id
      name
    }
  }
`);

export const DepartmentsQuery = graphql(`
  query Departments {
    departments {
      id
      name
      code
      description
      headcount
      parent {
        id
        name
      }
      head {
        id
        fullName
      }
    }
  }
`);

export const PositionsQuery = graphql(`
  query Positions($departmentId: ID) {
    positions(departmentId: $departmentId) {
      id
      title
      code
      grade
      salaryMin
      salaryMax
      department {
        id
        name
      }
    }
  }
`);

export const LocationsQuery = graphql(`
  query Locations {
    locations {
      id
      name
      address
      city
      state
      country
      timezone
      headcount
    }
  }
`);

export const OrganizationChartQuery = graphql(`
  query OrganizationChart {
    organizationChart {
      id
      name
      title
      department
      managerId
      directReportCount
    }
  }
`);
