# React guide

## Folder structure

```
frontend/src/
  App.tsx, main.tsx          providers: theme, Apollo, auth, router, toasts
  routes/router.tsx          lazy routes + ProtectedRoute guards
  layouts/                   AppLayout, Sidebar, GlobalSearch, NotificationMenu, ProfileMenu
  features/<module>/         pages, schemas and helpers per HR module
  components/common|tables|charts|forms|upload   reusable UI
  graphql/fragments|queries|mutations|generated  typed operations
  services/                  Apollo client, CSRF token, login/logout, uploads
  stores/                    Zustand (UI preferences, toasts)
  hooks/ utils/ theme/ test/
```

## Data flow

1. A page calls `useQuery(EmployeesQuery, { variables })`. The document is a typed `TypedDocumentNode` from GraphQL Code Generator.
2. Apollo's link chain adds `X-CSRF-Token` (`services/csrf.ts`) and sends the session cookie (`credentials: 'same-origin'`).
3. Results land in the normalized cache. Mutations either return updated entities (cache updates automatically by `__typename:id`) or use `refetchQueries` for lists and aggregates.
4. Errors: `utils/errors.ts` turns `extensions.fieldErrors` into React Hook Form errors (`setError`) and messages into toasts.

## State management

| State | Where |
| --- | --- |
| Server data (employees, leave, approvals…) | Apollo cache only |
| Current user & permissions | `AuthProvider` (wraps the `viewer` query) |
| Form state | React Hook Form + Zod |
| UI preferences (sidebar collapsed, color mode) | Zustand with `persist` |
| Toasts | Zustand store, rendered by `Toaster` |

## Forms

Every form has a Zod schema that mirrors the Drupal validation (Drupal is still the authority):

```ts
export const leaveRequestSchema = z.object({ ... })
  .refine((v) => v.endDate >= v.startDate, { path: ['endDate'], message: 'End date must be on or after the start date.' });

const { control, handleSubmit, setError } = useForm({ resolver: zodResolver(leaveRequestSchema) });
```

`FormTextField` and `FormSelect` connect MUI inputs to React Hook Form and show client or server errors as accessible helper text.

The onboarding wizard (`features/onboarding`) shows advanced patterns: one schema per step, `useFieldArray` for repeatable rows, `useWatch` for conditional fields and dependent dropdowns, debounced autosave, server error mapping and a review step.

## Security in the UI

* `ProtectedRoute` redirects anonymous users to `/login?redirect=…` (`safeRedirect` blocks open redirects) and shows a 403 page without the permission.
* `<Can permission=…>` hides actions the viewer cannot use.
* These are **UX only**. The API enforces every rule; E2E tests call the API directly to prove it.
* No tokens are stored in `localStorage`; only the logout CSRF token is kept in `sessionStorage`.
* CSV exports escape formula injection (`=`, `+`, `-`, `@`).

## Reusable components

| Component | Purpose |
| --- | --- |
| `DataTable` | TanStack Table + MUI; server-side pagination and sorting, accessible caption, `aria-sort`, skeletons, empty state |
| `ChartCard` + `Charts` | Recharts wrappers; the chart is decorative for screen readers and the same data is rendered as a visually hidden table |
| `PageHeader` | H1, breadcrumbs, actions, document title |
| `ConfirmDialog` | Confirmation with optional or required comment |
| `FileUpload` | Validated upload to Drupal private storage with drag and drop |
| `StatusChip`, `StatCard`, `PersonAvatar`, `EmptyState`, `ErrorState`, `ErrorBoundary` | UI building blocks |

## Performance

* Route-level code splitting with `React.lazy`; vendor chunks split by library family (React, MUI, Apollo, charts, forms).
* Server-side pagination, filtering and sorting; debounced search inputs.
* Apollo `cache-and-network` for instant navigation with background refresh.

## Commands

```bash
npm run dev            # Vite on :5174 with proxy to DDEV
npm run codegen        # regenerate GraphQL types from the Drupal SDL
npm run lint && npm run typecheck && npm run format:check
npm test               # Vitest
npm run e2e            # Playwright (needs the backend running)
npm run build
```
