# Tracepoint Bug Tracker

A production-style college project for managing bug reports and demonstrating secure CI/CD. The browser app, Express API, PostgreSQL schema, tests, security scans, Docker images, and deployment handoff are implemented as working components.

## Features

- JWT login, bcrypt password hashes, protected API routes, role-based server authorization, and rate-limited login.
- Bug reports with generated IDs, priority, severity, category, assignment, search, filters, pagination, comments, and an audit trail.
- Enforced role-aware workflow: Open -> Assigned -> In progress -> Fixed -> Testing -> Closed, with Testing -> Reopened -> In progress.
- Live dashboard statistics and status/priority charts.
- Admin user creation and directory; reporter, developer, tester, and admin access levels.
- PostgreSQL migration on startup and optional development seed accounts/sample issues.
- Docker Compose frontend/API/database, health checks, non-root runtime images, and a read-only API container.
- GitHub Actions tests, lint, dependency audits, Semgrep, Gitleaks, Trivy container scans, GHCR publishing, and a post-CI Render deployment hook.

## Architecture

The React/Vite client is served by unprivileged Nginx. Nginx proxies same-origin `/api` requests to Express. Express validates and authorizes requests before parameterized PostgreSQL queries. See [docs/architecture.md](docs/architecture.md) for runtime, delivery, ER, and issue-flow diagrams.

## Run with Docker

Requirements: Docker Desktop / Docker Engine with Compose v2.

```powershell
Copy-Item .env.example .env
```

Edit `.env` and replace the local placeholder values, then start the stack:

```bash
docker compose up --build
```

Open <http://localhost:8080>. The API health check is <http://localhost:8080/api/health>. Compose waits for PostgreSQL and the API health check before marking the frontend ready. The database uses a named volume and binds to loopback on port `5432` for local integration tests. Stop with `docker compose down`; keep the volume. To erase local database data, use `docker compose down -v`.

The example file enables `SEED_DEMO_DATA=true` for a demonstration. Demo credentials are listed in [docs/demo-scenario.md](docs/demo-scenario.md). They are development-only; disable seed data and rotate all credentials before deployment.

## Run locally without Docker

Requirements: Node.js 20+, npm, and a reachable PostgreSQL 16 database.

1. Create a database and apply configuration values from `.env.example` in your shell. For the API, set `DATABASE_URL`, a `JWT_SECRET` of at least 32 characters, `PORT=3000`, `FRONTEND_URL=http://localhost:5173`, and optionally `SEED_DEMO_DATA=true`.
2. Install and start the API:

```bash
cd backend
npm ci
npm run dev
```

3. In a second terminal, install/start the web app:

```bash
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. Configure `VITE_API_URL=http://localhost:3000/api` when using the Vite dev server directly; the production Docker proxy does not need it. The API applies `database/migrations/001_initial.sql` during startup. In PowerShell, set env vars with `$env:NAME = 'value'`; do not commit them.

## API overview

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Public, rate-limited |
| `POST` | `/api/auth/register` | Public; creates reporter role only |
| `GET` | `/api/auth/me` | Authenticated |
| `PUT` | `/api/auth/profile` | Authenticated; current password required to change password |
| `GET` | `/api/health` | Public, database check |
| `GET` | `/api/dashboard` | Authenticated, scoped data |
| `GET`, `POST` | `/api/bugs` | Authenticated list; admin/developer/reporter create |
| `GET`, `PUT`, `DELETE` | `/api/bugs/:id` | Visibility-scoped read; admin/assigned developer edit; admin delete |
| `PUT` | `/api/bugs/:id/status` | Role- and transition-checked |
| `PUT` | `/api/bugs/:id/assign` | Admin only |
| `GET`, `POST` | `/api/bugs/:id/comments` | Visible issue users |
| `GET`, `POST` | `/api/users` | Admin only |
| `GET`, `PUT`, `DELETE` | `/api/users/:id` | Admin only; deletion is blocked for accounts with issue history |
| `GET` | `/api/users/options` | Authenticated; safe names/roles for filters |
| `GET` | `/api/system` | Admin only |

Bug list supports `q`, `status`, `priority`, `severity`, `assigned_to`, `reporter_id`, `page`, and `limit` query parameters. Each response uses a JSON object with a resource key and, for lists, pagination metadata. Invalid inputs return 400; hidden/missing bugs return 404.

## Tests and quality

Run from each package folder:

```bash
cd backend
npm ci
npm run lint
npm test
npm audit --audit-level=high
```

The backend integration test uses a real database when `DATABASE_URL` is set; it is skipped when no test database is configured. GitHub Actions provides an isolated PostgreSQL service and runs the integration test. Frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm test
npm run build
npm audit --audit-level=high
```

`backend/tests/workflow.test.js` verifies state authorization/visibility; `backend/tests/api.integration.test.js` exercises authentication, CRUD, assignment, comments, history, and status rules against PostgreSQL. The frontend test submits invalid credentials and verifies the API error is shown.

## CI/CD and security

Pull requests and pushes to any branch run both package lint/test suites, frontend formatting/build, npm dependency audits, Semgrep Node.js static analysis, and Gitleaks secret detection. A dependent job builds API/web containers and blocks on HIGH/CRITICAL Trivy findings. Only a successful push to `main` publishes the already-scanned images to GHCR with both the commit SHA and `latest` tags.

CD runs only when the `main` CI workflow completes successfully. Set the GitHub Actions secrets `RENDER_DEPLOY_HOOK_WEB` and `RENDER_DEPLOY_HOOK_API` to deploy the two Render image services; missing hooks are reported and skipped individually. Hosting accounts, database, registry visibility/access, and hook credentials must be configured by the project owner. Full steps are in [docs/ci-cd.md](docs/ci-cd.md).

Application security details and boundaries are in [docs/security.md](docs/security.md). `.env.example` contains local placeholders only. Production must use fresh DB/JWT secrets, TLS database access, `SEED_DEMO_DATA=false`, and hosting/GitHub secret storage.

## College presentation

Follow [docs/demo-scenario.md](docs/demo-scenario.md) for the reporter -> developer -> tester flow and a pipeline failure/success demonstration. [docs/architecture.md](docs/architecture.md) contains architecture, pipeline, and ER diagrams.

## Limitations and deployment notes

- Live deployment needs the repository owner to create/configure the GHCR-backed Render services, a PostgreSQL service, and deploy hook secrets. Those external accounts/secrets cannot be provisioned from this repository.
- GHCR images are tagged with commit SHA, not `latest`, so a production service should be configured to deploy the newly published SHA or use a protected orchestration hook that updates both services.
- The demo seed credentials and `.env.example` placeholders are local-only. The project is a college demonstration baseline, not a substitute for an organization-specific threat model, key rotation, backups, or production incident controls.
- The backend exposes a small admin user-creation API; there is no email invitation, account recovery, or self-service role change.

## Troubleshooting

See [docs/troubleshooting.md](docs/troubleshooting.md) for common startup, login, visibility, port, and deployment issues.
