import { graphql } from '../generated';

export const DocumentsQuery = graphql(`
  query Documents($filter: DocumentFilter, $offset: Int, $limit: Int) {
    documents(filter: $filter, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        ...DocumentFields
      }
    }
  }
`);

export const DocumentVersionsQuery = graphql(`
  query DocumentVersions($id: ID!) {
    document(id: $id) {
      id
      title
      versions {
        revisionId
        version
        fileName
        createdAt
        author
        log
        downloadUrl
      }
    }
  }
`);
