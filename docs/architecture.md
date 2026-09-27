# Architecture and Project Flow

## Runtime architecture

```mermaid
flowchart LR
  U[Reporter, developer, tester, admin] -->|HTTPS / browser| W[React + Vite static web client]
  W -->|/api via same-origin proxy| A[Express REST API]
  A -->|parameterized SQL| P[(PostgreSQL)]
  A -->|bcrypt hash / JWT verify| I[Identity and role policies]
```

The React client serves the dashboard and issue workflow. Nginx serves its production build and reverse-proxies `/api` to Express. Express validates requests, authenticates JWTs, applies role and record-visibility rules, and uses parameterized queries against PostgreSQL. The database stores users, issues, comments, and field-level history.

## Delivery architecture

```mermaid
flowchart LR
  D[Developer push or pull request] --> G[GitHub Actions]
  G --> L[Lint and tests]
  L --> S[Dependency audit, Semgrep, Gitleaks]
  S --> B[Frontend build and Docker builds]
  B --> T[Trivy image scans]
  T -->|main branch only| R[GitHub Container Registry]
  R --> C[CD workflow after successful CI]
  C -->|optional deploy hook| P[Render image services]
```

## Data model

```mermaid
erDiagram
  USERS ||--o{ BUGS : reports
  USERS o|--o{ BUGS : assigned_to
  USERS ||--o{ COMMENTS : writes
  BUGS ||--o{ COMMENTS : contains
  USERS ||--o{ BUG_HISTORY : changes
  BUGS ||--o{ BUG_HISTORY : records
  USERS {
    bigint id PK
    string name
    string email UK
    string password_hash
    string role
  }
  BUGS {
    bigint id PK
    string bug_number UK
    string title
    string priority
    string severity
    string status
    bigint reporter_id FK
    bigint assigned_to FK
  }
  COMMENTS {
    bigint id PK
    bigint bug_id FK
    bigint user_id FK
    string comment
  }
  BUG_HISTORY {
    bigint id PK
    bigint bug_id FK
    bigint user_id FK
    string field
    string old_value
    string new_value
  }
```

## Issue lifecycle

1. A reporter submits a title, reproduction details, category, priority, and severity.
2. The API validates input and records the reporter. Admin assignment moves an open issue into the assigned state and records both changes in history.
3. The assigned developer moves it through in-progress and fixed, documenting discussion in comments.
4. The developer submits the fix to testing. A tester closes it or reopens it for more work.
5. Every status and editable field change is stored in the audit history.
6. Separately, a code push runs CI. A passing main-branch build is published to GHCR; CD calls the configured deployment hook.

## Technology notes

- React, React Router, and Vite provide the responsive client, client-side navigation, and production asset build.
- Express and Node.js implement the REST API. Zod validates request bodies; `pg` sends parameterized statements.
- PostgreSQL provides relational storage, foreign keys, indexes, and database-enforced value constraints.
- bcryptjs hashes passwords. Short-lived signed JWTs authenticate API requests; role checks and SQL visibility filters enforce access on the server.
- Docker Compose provides a reproducible local frontend/API/database stack. Production images run as non-root where applicable.
- GitHub Actions gates image publication on lint, tests, dependency audit, static analysis, secret detection, image build, and Trivy scans.
