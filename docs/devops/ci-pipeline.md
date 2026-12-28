# Continuous integration

[ci.yml](../../.github/workflows/ci.yml) handles pushes to `devops/spacium-ci-cd`, pull requests targeting `main`, and manual dispatch. Leave `release_sha` empty for a validation-only dispatch. A PR tests GitHub's merge revision. A feature push tests the head commit. Both events can occur for an open PR.

## Frontend

Node 22.23.3 matches the Dockerfile. The setup action caches npm downloads by `frontend/package-lock.json`. From `frontend/` run

```sh
npm ci
npm test -- --reporter=default --reporter=junit --outputFile.junit=vitest.xml
npm run build
```

The build executes `tsc -b && vite build`. CI then runs `node ../deploy/theme-bootstrap.mjs` from the frontend directory. The workflow retains counts and the production bundle for five days, plus the verified JAR for one day. A failed test terminates the build path.

## Backend

On a disposable Linux machine with Docker, OpenSSL, Java 21, Maven and Python 3.11+, from the repository root run

```sh
bash scripts/devops/backend-ci.sh
python3 scripts/devops/reports.py backend
```

The script starts a pinned PostgreSQL 17 container with tmpfs data and a random loopback port. It creates unique masked passwords, waits for TCP readiness, then runs `scripts/db/provision-roles.sql`. The two JDBC URLs end in `spacium_test`. The test fixture alone uses `TEST_ADMIN_*` for privileged setup. The Spring test profile overrides `TEST_DB_*` for the restricted pool. Flyway takes `MIGRATION_DB_*` for the schema.

The script executes `mvn -B -ntp clean verify` in `backend/` and runs `deploy/verify.sql` over TCP as `spacium_runtime` before stopping its container. Maven dependencies are cached by POM. The on-demand `OptimizationPreviewBenchmark` is a performance measurement outside Maven's standard test patterns.

## Gate and evidence

[reports.py](../../scripts/devops/reports.py) rejects empty suites overall, any failures, errors or skips, and missing security, project, shape, furniture or optimization integration suites. Totals come from XML. Raw Surefire files and JVM properties stay on the runner.

The gate runs even after a failed dependency and requires both job results to be `success`. A nonempty release request also requires an eligible revision and PR approval. The package job needs this gate. Require **both** the quality gate and the build/validation job in branch protection so that a broken deployment rehearsal blocks merging. See [failure procedures](rollback.md).
