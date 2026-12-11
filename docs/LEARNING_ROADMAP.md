# 12-week learning roadmap

Each week maps to real code in this repository. Read the code, run the tests, then change something and watch the tests.

| Week | Topic | Study in this repo | Exercise |
| --- | --- | --- | --- |
| 1 | Foundation: DDEV, Composer, Vite, Git | `backend/.ddev`, `backend/composer.json`, `frontend/vite.config.ts`, `scripts/setup.sh` | Run setup from scratch; explain the Vite proxy |
| 2 | Drupal entities, fields, access | `hrflow_core/src/Entity/HrEntityBase.php`, `hrflow_employee/src/Entity/*`, `Access/*` | Add an `emergency_contact` base field and expose it |
| 3 | GraphQL fundamentals | `schema.graphqls`, `GraphqlServer.php`, `Resolver/*` | Add a query `positionsByGrade(grade)` with a kernel test |
| 4 | React fundamentals: JSX, props, state, hooks, MUI | `components/common/*`, `features/dashboard` | Add a stat card; build a small component with props |
| 5 | Apollo Client, codegen, data tables | `graphql/*`, `services/apolloClient.ts`, `features/employees/EmployeesPage.tsx`, `components/tables/DataTable.tsx` | Add a "Location" filter to the employee list |
| 6 | Authentication & authorization | `services/auth.ts`, `features/auth/*`, `HrAccess.php`, `SECURITY.md` | Write an E2E test proving a manager cannot see another team |
| 7 | Organization & recruitment | `OrgChartPage.tsx`, `orgTree.ts`, `RecruitmentService.php`, `PipelineBoard.tsx` | Add a "Withdrawn" stage end to end |
| 8 | Complex forms | `features/onboarding/*`, `OnboardingValidator.php` | Add a conditional field to step 7 (client + server) |
| 9 | Workflows, transactions, events | `ApprovalService.php`, `LeaveService.php`, `LeaveWorkflowTest.php` | Require HR approval for unpaid leave of any length |
| 10 | Benefits, documents, analytics | `BenefitsService.php`, `FileController.php`, `ReportService.php`, `components/charts/*` | Add a "tenure bands" chart |
| 11 | Testing & DevSecOps | `tests/`, `src/**/*.test.tsx`, `e2e/`, `.github/workflows/ci.yml`, Dockerfile | Push a branch and read every CI job |
| 12 | AWS & interview prep | `infrastructure/terraform`, `AWS_ARCHITECTURE.md`, `INTERVIEW_QUESTIONS.md` | Run `terraform plan` in a sandbox account; present the architecture in 10 minutes |

## Concepts checklist

* **React:** components, props, state, effects, custom hooks, context, routing, lazy loading, error boundaries, forms, optimistic vs refetch updates, testing with RTL.
* **TypeScript:** strict mode, generated types, discriminated unions in GraphQL results, generics in `DataTable<T>`.
* **GraphQL:** schema design, input types, enums, fragments, variables, pagination, errors, authorization in resolvers, batching.
* **Drupal:** entities, access handlers, field access, services/DI, events, hooks, plugins, queue, cron, config, kernel tests.
* **Security:** session vs token auth, CSRF, least privilege, record/field-level authorization, upload validation, audit.
* **DevOps:** containers, CI, scanning, IaC, blue/green vs rolling deployments, observability.
