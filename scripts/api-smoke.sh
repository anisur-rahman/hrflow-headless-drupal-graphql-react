#!/usr/bin/env bash
# Smoke test for the HRFlow GraphQL API.
# Logs in as a demo user and runs every read query, failing on any error.
# Usage: scripts/api-smoke.sh [username]  (needs HRFLOW_DEMO_PASSWORD, see .env)
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && set -a && . ./.env && set +a
USER_NAME="${1:-hradmin.demo}"
BASE="${HRFLOW_API_URL:-https://hrflow-headless.ddev.site}"
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT

login=$(curl -sk -c "$JAR" -b "$JAR" -X POST "$BASE/user/login?_format=json" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"$USER_NAME\",\"pass\":\"$HRFLOW_DEMO_PASSWORD\"}")
echo "$login" | grep -q csrf_token || { echo "Login failed: $login"; exit 1; }
TOKEN=$(curl -sk -c "$JAR" -b "$JAR" "$BASE/session/token")

failures=0
run() {
  local name="$1" query="$2"
  local body
  body=$(python3 -c 'import json,sys; print(json.dumps({"query": sys.argv[1]}))' "$query")
  local out
  out=$(curl -sk -c "$JAR" -b "$JAR" -X POST "$BASE/graphql" \
    -H 'Content-Type: application/json' -H "X-CSRF-Token: $TOKEN" -d "$body")
  if echo "$out" | python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(1 if d.get("errors") else 0)'; then
    printf '  ok    %s\n' "$name"
  else
    printf '  FAIL  %s: %s\n' "$name" "$(echo "$out" | head -c 400)"
    failures=$((failures + 1))
  fi
}

echo "GraphQL smoke test as $USER_NAME"
run viewer '{ viewer { id name roles permissions emailNotifications unreadNotifications employee { id fullName } } }'
run search '{ search(term: "an") { type id title subtitle url } }'
run employees '{ employees(filter: {status: ACTIVE}, sort: HIRE_DATE, direction: DESC, limit: 10) { total items { id employeeNumber fullName email phone salary hireDate employmentType status canEdit canViewSensitive department { name } position { title salaryMin } location { name } manager { fullName } } } }'
run employee '{ viewer { employee { id history { changeType effectiveDate description } directReports { fullName } } } }'
run organization '{ departments { id name code headcount head { fullName } parent { name } } positions { id title department { name } } locations { id name city headcount } organizationChart { id name title department managerId directReportCount } }'
run leave '{ leaveRequests(filter: {scope: MINE}) { total items { id leaveType status startDate endDate days canCancel canDecide approval { status } } } leaveBalance { leaveType year entitled used pending available } holidays(year: 2027) { date name } }'
run calendar '{ teamCalendar(from: "2026-12-01", to: "2027-02-28") { id employee { fullName } leaveType startDate endDate status } }'
run approvals '{ approvalInbox { total items { id type title status currentLevel totalLevels approverRole canDecide requester { fullName } history { action actor at } } } mine: approvalInbox(box: MY_REQUESTS) { total } }'
run notifications '{ notifications(limit: 5) { total unread items { id message link type read createdAt } } }'
run dashboard '{ dashboardStatistics { scope totalEmployees activeEmployees newHires onLeaveToday pendingApprovals openJobs activeCandidates onboardingInProgress departmentHeadcount { label value } hiresByMonth { label value } recentActivity { action actor message createdAt } } }'
run documents '{ documents(limit: 5) { total items { id title category accessLevel version fileName fileSize downloadUrl employee { fullName } versions { version fileName downloadUrl } } } }'
run benefits '{ benefitsPlans { id name type provider employeeMonthlyCost eligibleEmploymentTypes ineligibilityReason } benefitEnrollments(includeHistory: true) { id plan { name } coverageLevel status monthlyCost dependents { name relationship } } enrollmentWindow { open reason start end } }'
run onboarding '{ onboardingProgress { id trackingNumber status progress } }'
if [[ "$USER_NAME" =~ ^(hradmin|hr|recruiter)\.demo$ ]]; then
  run jobs '{ jobPostings(limit: 5) { total items { id reference title status openings applicationCount department { name } hiringManager { fullName } } } }'
fi
if [[ "$USER_NAME" =~ ^(hradmin|recruiter)\.demo$ ]]; then
  run applications '{ jobApplications(limit: 20) { total items { id candidateName stage rating hirePending resumeUrl job { title } history { stage at } } } }'
fi
if [[ "$USER_NAME" =~ ^(hradmin|hr)\.demo$ ]]; then
  run onboardingList '{ onboardingApplications(limit: 5) { total items { id trackingNumber status progress completedSteps employee { fullName } approval { status currentLevel } } } }'
  run reports '{ workforceReports { scope headcount turnoverRate headcountByDepartment { label value } headcountByLocation { label value } employmentTypes { label value } genderDistribution { label value } ageBands { label value } hiresByMonth { label value } terminationsByMonth { label value } leaveUtilization { label value } recruitmentFunnel { label value } onboardingStatus { label value } } }'
fi
if [[ "$USER_NAME" == "hradmin.demo" ]]; then
  run admin '{ auditLogs(limit: 5) { total items { action actor message createdAt } } systemUsers { total items { id name roles active employee { fullName } } } roles { id label } systemSettings { annualLeaveDays holidays { date name } } }'
fi

echo "Failures: $failures"
exit $failures
