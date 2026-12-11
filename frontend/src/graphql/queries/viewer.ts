import { graphql } from '../generated';

export const ViewerQuery = graphql(`
  query Viewer {
    viewer {
      id
      name
      email
      roles
      permissions
      emailNotifications
      unreadNotifications
      employee {
        id
        fullName
        firstName
        employeeNumber
        position {
          title
        }
        department {
          name
        }
      }
    }
  }
`);

export const GlobalSearchQuery = graphql(`
  query GlobalSearch($term: String!) {
    search(term: $term, limit: 6) {
      type
      id
      title
      subtitle
      url
    }
  }
`);

export const NotificationsQuery = graphql(`
  query Notifications($unreadOnly: Boolean, $offset: Int, $limit: Int) {
    notifications(unreadOnly: $unreadOnly, offset: $offset, limit: $limit) {
      total
      unread
      items {
        id
        message
        link
        type
        read
        createdAt
      }
    }
  }
`);
