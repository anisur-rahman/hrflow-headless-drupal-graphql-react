import { graphql } from '../generated';

export const AuditLogsQuery = graphql(`
  query AuditLogs($action: String, $offset: Int, $limit: Int) {
    auditLogs(action: $action, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        id
        action
        actor
        targetType
        targetId
        message
        ip
        createdAt
      }
    }
  }
`);

export const SystemUsersQuery = graphql(`
  query SystemUsers($search: String, $offset: Int, $limit: Int) {
    systemUsers(search: $search, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        id
        name
        email
        roles
        active
        lastAccess
        employee {
          id
          fullName
        }
      }
    }
    roles {
      id
      label
    }
  }
`);

export const SystemSettingsQuery = graphql(`
  query SystemSettings {
    systemSettings {
      annualLeaveDays
      sickLeaveDays
      personalLeaveDays
      carryOverMaxDays
      escalationDays
      openEnrollmentStart
      openEnrollmentEnd
      newHireEnrollmentDays
      holidays {
        date
        name
      }
    }
  }
`);
