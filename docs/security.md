# Security Controls

- Passwords are hashed with bcryptjs at cost 12. Login is rate-limited; errors do not reveal whether an email exists.
- API access requires an 8-hour JWT. Role checks and role-specific record filters run on the server. Reporter access is limited to reported issues; developers see assigned or reported issues; testers and admins can see all issues.
- Request bodies are validated with Zod, SQL values are parameterized, and PostgreSQL checks allowed roles, severities, priorities, and states.
- Helmet adds HTTP security headers. CORS permits only configured frontend origins, JSON bodies are size-limited, and the API does not expose Express headers.
- Logs redact authorization, cookies, and password fields. Unexpected errors return a generic 500 response.
- `.env` is ignored by Git. `.env.example` contains replaceable local placeholders; production secrets belong in GitHub Actions/hosting secrets.
- CI runs `npm audit`, Semgrep's Node.js rules, Gitleaks, and Trivy HIGH/CRITICAL scans. The image publish job depends on all checks and scans.
- The API runs as the built-in non-root `node` user, the frontend uses the unprivileged Nginx image, the API container has a read-only root filesystem, and services have health checks.

Demo account passwords and the Compose placeholder values are intentionally unsuitable for production. Set fresh credentials and a randomly generated JWT secret before deployment, disable demo seeding, and restrict database/network access.
