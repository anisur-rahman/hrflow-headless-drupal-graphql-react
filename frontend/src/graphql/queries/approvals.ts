import { graphql } from '../generated';

export const ApprovalInboxQuery = graphql(`
  query ApprovalInbox($box: ApprovalBox, $status: ApprovalStatus, $offset: Int, $limit: Int) {
    approvalInbox(box: $box, status: $status, offset: $offset, limit: $limit) {
      total
      offset
      limit
      items {
        ...ApprovalFields
      }
    }
  }
`);
