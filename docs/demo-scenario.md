# Demonstration Scenario

## Demo accounts

These accounts are created only when `SEED_DEMO_DATA=true` (enabled by the local Compose example). They are predictable development credentials, not production credentials.

| Role | Email | Local password variable |
| --- | --- | --- |
| Admin | `admin@bugtracker.local` | `DEMO_ADMIN_PASSWORD` |
| Developer | `developer@bugtracker.local` | `DEMO_DEVELOPER_PASSWORD` |
| Tester | `tester@bugtracker.local` | `DEMO_TESTER_PASSWORD` |
| Reporter | `reporter@bugtracker.local` | `DEMO_REPORTER_PASSWORD` |

Copy `.env.example` to `.env`, replace each demo password placeholder with a value satisfying the password policy, and use that local value to sign in. The ignored `.env` file contains demonstration credentials only; never commit it.

## Walkthrough

1. Sign in as the reporter and create an issue titled `Login button not working`, with high priority and major severity. Add steps to reproduce and select Authentication as the category.
2. Open the issue from the tracker and show its generated bug number, status, metadata, discussion, and audit history.
3. Sign in as the admin and assign the issue to the developer. Show the automatic `Open -> Assigned` transition and history entries.
4. Sign in as the developer and move it through `In progress -> Fixed -> Testing`. Add a comment describing the fix.
5. Sign in as the tester and either close the issue or reopen it to demonstrate rejection and the developer rework path.
6. Return to the dashboard to show live counts and status/priority/severity charts. Use search and status, priority, severity, assignee, and reporter filters in the issue tracker.
7. Push a source change to a GitHub branch or open a pull request. Show lint, backend and frontend tests, npm audit, Semgrep, Gitleaks, Docker builds, and Trivy scans.
8. Merge to `main` to publish the scanned API and frontend images to GHCR. With `RENDER_DEPLOY_HOOK_WEB` and `RENDER_DEPLOY_HOOK_API` configured, show the CD workflow triggering the Render deployments.

## Pipeline failure demonstration

For a controlled presentation, make a temporary test assertion fail on a branch and push it. The verify job fails and the dependent container job does not run. Revert the test-only change before merging.
