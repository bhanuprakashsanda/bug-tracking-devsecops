# Troubleshooting

- **Compose reports a missing variable:** copy `.env.example` to `.env` and replace the local placeholders.
- **API waits for PostgreSQL:** check `docker compose ps` and `docker compose logs db api`; the API retries startup while migrations wait for database readiness.
- **Login does not work:** verify `SEED_DEMO_DATA=true` and all four `DEMO_*_PASSWORD` variables, then inspect API logs. Demo users are inserted on startup; existing demo email rows retain their existing password hashes.
- **Frontend cannot reach the API:** browser traffic uses the same-origin `/api` Nginx proxy. Check that the `api` service is healthy and avoid setting `VITE_API_URL` in the production bundle.
- **A reporter cannot see an issue:** reporters only see issues they submitted. Developers see assigned or submitted issues. Admins and testers can browse all records.
- **A workflow action is rejected:** only valid role-specific transitions are allowed. Testers close/reopen issues in `testing`; developers handle fixes and reopened work.
- **Port 8080 is busy:** edit the host-side port in `docker-compose.yml`, keeping the container side as `8080`.
- **GHCR deployment fails:** confirm package write permissions, image visibility or registry access, and that the hosting services use a SHA tag published by a successful `main` workflow.
