# GraphQL API

* **Endpoint:** `POST /graphql` (JSON body `{ query, variables, operationName }`)
* **Contract:** [`schema.graphqls`](../backend/web/modules/custom/hrflow_graphql/graphql/schema.graphqls). Browse it with any GraphQL IDE (introspection is enabled outside production).
* **Auth:** Drupal session cookie + `X-CSRF-Token` header (from `GET /session/token`). Only `viewer` is available anonymously (it returns `null`).

## Getting a session (curl)

```bash
BASE=https://hrflow-headless.ddev.site
curl -sk -c jar -b jar -X POST "$BASE/user/login?_format=json" \
  -H 'Content-Type: application/json' -d '{"name":"manager.demo","pass":"<demo password>"}'
TOKEN=$(curl -sk -c jar -b jar "$BASE/session/token")
curl -sk -c jar -b jar -X POST "$BASE/graphql" -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $TOKEN" -d '{"query":"{ viewer { name roles permissions } }"}'
```

## Conventions

| Topic | Convention |
| --- | --- |
| IDs | `ID` strings (Drupal entity ids) |
| Dates | `String` `YYYY-MM-DD`; timestamps ISO 8601 |
| Enums | Upper case (`ANNUAL`, `ON_LEAVE`); stored lower case in Drupal |
| Pagination | `offset`/`limit` (max 100); connections return `{ items total offset limit }` |
| Filtering/sorting | Input objects (`EmployeeFilter`, `LeaveFilter`, `DocumentFilter`), `sort` + `direction` enums |
| Restricted fields | Resolve to `null` (e.g. `Employee.salary` for a manager) instead of failing the query |
| Out-of-scope records | `NOT_FOUND` (existence is not revealed) |

## Errors

```json
{
  "errors": [{
    "message": "These dates overlap an existing pending or approved leave request.",
    "path": ["createLeaveRequest"],
    "extensions": {
      "code": "VALIDATION",
      "fieldErrors": { "startDate": "These dates overlap an existing pending or approved leave request." }
    }
  }]
}
```

| `extensions.code` | Meaning |
| --- | --- |
| `UNAUTHENTICATED` | No session |
| `FORBIDDEN` | Authenticated but not allowed |
| `NOT_FOUND` | Missing or not visible |
| `VALIDATION` | Input failed validation; see `fieldErrors` |
| `CONFLICT` | Workflow conflict (already decided, already submitted, invalid stage transition) |
| `BAD_REQUEST` | Malformed query or input |
| `RATE_LIMITED` | HTTP 429, more than `rate_limit_per_minute` requests |
| `INTERNAL_SERVER_ERROR` | Unexpected failure (details only in Drupal logs) |

## Operations

### Queries

| Field | Description | Access |
| --- | --- | --- |
| `viewer` | Current user, roles, HRFlow permissions, employee, unread count | Anyone (null when anonymous) |
| `search(term)` | Employees, jobs, documents the viewer can see | Authenticated |
| `employees(filter, sort, direction, offset, limit)` | Directory | Own record + reporting line, or all with *view all employees* |
| `employee(id)` | Profile incl. history, direct reports, `canEdit`, `canViewSensitive` | Same as above |
| `departments`, `positions(departmentId)`, `locations` | Organization structure | Authenticated |
| `organizationChart` | Flat node list (client builds the tree) | Visible employees |
| `leaveRequests(filter{scope: MINE/TEAM/ALL})`, `leaveBalance`, `teamCalendar`, `holidays` | Leave | Own / reports / *manage leave* |
| `approvalInbox(box: INBOX/MY_REQUESTS/ALL)`, `approval(id)` | Approvals | Assigned approver, HR queue, requester |
| `jobPostings`, `jobPosting`, `jobApplications` | Recruitment | *manage recruitment*; employees see open postings |
| `onboardingApplications`, `onboardingProgress(id)` | Onboarding | Own / reports / *manage onboarding* |
| `benefitsPlans`, `benefitEnrollments`, `enrollmentWindow` | Benefits | Own / *manage benefits* |
| `documents(filter)`, `document(id)` | Documents incl. `versions` | Access level rules |
| `notifications` | Notification center | Recipient |
| `dashboardStatistics`, `workforceReports` | Analytics | Organization (*view reports*), team (*view team reports*) or self |
| `auditLogs`, `systemUsers`, `roles`, `systemSettings` | Administration | *view audit log* / *administer hrflow* |

### Mutations

| Mutation | Notes |
| --- | --- |
| `createEmployee`, `updateEmployee`, `deactivateEmployee` | *manage employees*; history and audit entries are automatic |
| `saveDepartment`, `savePosition` | *manage organization* |
| `createLeaveRequest` | Returns `{ id status message leaveRequest }`; validates dates, overlap, balance; routes approval |
| `approveLeaveRequest`, `rejectLeaveRequest`, `cancelLeaveRequest` | Rejection needs a comment; cancel restores the balance |
| `approveRequest`, `rejectRequest`, `delegateApproval` | Generic approval engine |
| `createJobPosting`, `updateJobPosting`, `submitApplication`, `moveApplicationStage`, `scheduleInterview` | Moving to `HIRED` requests HR approval |
| `startOnboarding`, `saveOnboardingDraft(step, data, validate)`, `submitOnboarding` | Draft saves validate only when `validate: true` |
| `enrollBenefits` | Eligibility, window and dependent rules |
| `createDocument`, `updateDocument` | Upload first via `POST /api/files` |
| `markNotificationRead`, `markAllNotificationsRead`, `updateNotificationPreferences` | |
| `assignRoles`, `updateSystemSettings` | *administer hrflow* |

## Examples

```graphql
query GetEmployee($id: ID!) {
  employee(id: $id) {
    employeeNumber
    fullName
    email
    salary            # null unless own record or HR
    department { name }
    manager { fullName }
  }
}
```

```graphql
mutation CreateLeaveRequest {
  createLeaveRequest(input: { leaveType: ANNUAL, startDate: "2027-03-08", endDate: "2027-03-12", reason: "Family vacation" }) {
    id
    status
    message
  }
}
# → { "data": { "createLeaveRequest": { "id": "197", "status": "PENDING",
#      "message": "Leave request submitted successfully (5 working day(s))." } } }
```

## REST endpoints (files)

| Endpoint | Purpose |
| --- | --- |
| `POST /api/files` (multipart `file`, CSRF header) | Upload to private storage; returns `{ id, name, size, mimeType }`. Max 10 MB; pdf, png, jpg, docx, txt; content type is sniffed. |
| `GET /api/files/{fid}/download` | Download an upload you own or can see through the entity using it |
| `GET /api/documents/{id}/download[?revision=N]` | Download a document version (access checked, audited) |
| `GET /api/health` | Database health for load balancers |

## Protections

* **Depth limit** (`max_query_depth`, default 10) and **complexity limit** (`max_query_complexity`, default 2000; list fields cost proportionally to `limit`).
* **Rate limiting** per user/IP with Drupal's flood service.
* **Introspection** disabled when `HRFLOW_ENV=production`.
* **Body limits:** 200 KB request body, JSON only, variables must be an object.
* **N+1 protection:** entity references resolve through `EntityBuffer`, which batches loads per type with `GraphQL\Deferred`; headcounts and application counts use one grouped query per request.
* **No HTTP caching** of API responses (`Cache-Control: private, no-store`).

## Frontend usage

Operations live in `frontend/src/graphql/{fragments,queries,mutations}` and are written with the generated `graphql()` function, so variables and results are fully typed:

```ts
const { data } = useQuery(EmployeesQuery, { variables: { filter: { status: 'ACTIVE' }, limit: 25 } });
data?.employees.items[0].department?.name; // typed
```

Run `npm run codegen` after changing the SDL or any operation; CI fails if `src/graphql/generated` is out of date.
