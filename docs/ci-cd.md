# CI/CD Workflow

## CI (`.github/workflows/ci.yml`)

Runs on pushes to `main`, pull requests, and manual dispatch. A temporary PostgreSQL service supports real API integration tests. The `verify` job installs locked dependencies, runs backend/frontend lint and tests, builds the frontend, audits dependencies, scans source with Semgrep, and scans the repository for secrets with Gitleaks. The dependent `container` job builds both images and fails on unfixed HIGH/CRITICAL Trivy findings. On `main` only, the exact scanned local image tags are pushed to GHCR with the commit SHA.

## CD (`.github/workflows/cd.yml`)

CD listens for completion of CI on `main` and proceeds only when its conclusion is successful. It POSTs the configured Render hooks stored in the `RENDER_DEPLOY_HOOK_WEB` and `RENDER_DEPLOY_HOOK_API` Actions secrets. Missing hooks are deliberately skipped with a visible notice; CI and image publication still complete.

## Configure GitHub

1. Push the repository to GitHub and enable Actions.
2. Ensure GitHub Actions has permission to write packages for the repository. CI uses the short-lived `GITHUB_TOKEN`; no registry password is stored in the repository.
3. After the first main-branch publication, set the GHCR package visibility to public if the Render services will pull without registry credentials. Otherwise configure a registry credential on the hosting platform.
4. Create Render Docker web services using `ghcr.io/<owner>/<repository>/bug-tracking-web:latest` and `ghcr.io/<owner>/<repository>/bug-tracking-api:latest`. CI also publishes the matching immutable commit SHA tags. Configure PostgreSQL separately and set the API environment variables described in the root README. Set the frontend service's `API_UPSTREAM` to the API's private internal URL (for example, `http://<api-service-name>:10000`). Keep the API private where possible; configure frontend origin and database TLS to match the service.
5. Generate a Render deploy hook for each service. Store the hook URLs as GitHub Actions secrets `RENDER_DEPLOY_HOOK_WEB` and `RENDER_DEPLOY_HOOK_API`. CD requests each configured hook only after all CI checks, image builds, and scans succeed.
6. Configure the Render image services to use the `latest` tag and the deploy hook to pull the updated image. The immutable SHA tags remain available to identify or roll back to a specific verified build. Never deploy `ci` tags. Disable demo seeding and replace demo credentials before making the services public.

The hosted services/database and provider account are intentionally external prerequisites. GitHub credentials and hosting credentials are not included in the repository.
