# Failed delivery and rollback

| Failure | Action |
| --- | --- |
| Vitest, TypeScript, Maven, missing tests or RLS | Inspect the failed step and count artifact. Fix the branch. The gate prevents packaging. |
| Image build or validation | Inspect the target and last logged stage. The publish job cannot start. |
| Registry push or readback | Treat the pair as incomplete, resolve package access and rerun the entire release. |
| Local pull or label mismatch | Verify the run summary and registry access. No candidate is started. |
| Migration, health or HTTPS failure | Stop further updates. Inspect the local project and schema compatibility before rollback. |

## Rehearsal

The hosted validator builds a second Web image from the tested tag with a deliberately invalid `index.html`. Caddy can remain healthy. The application probe must specifically reject the page. Other errors fail the drill. The validator reinstalls the original image without a reverse migration, rechecks service health and requires login to return the original user and organization IDs. The broken tag is local to the runner.

## Local operator

Read `%LOCALAPPDATA%\SpaciumDevOps\releases.json`. A `pending` entry records an attempted change. `current` is the last accepted pair. `previous` is the prior distinct successful pair. Acceptance updates the history only after checks. A failed first installation has no rollback target.

Before any update, back up PostgreSQL, GLB uploads and the private configuration as a consistent set. Verify the recovery procedure independently. Check the migration history and the older API's compatibility with the current schema and stored assets. If unsure, stop and use a forward fix or a separately verified recovery procedure.

Only after confirming compatibility run

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\devops\deploy-local.ps1 -Rollback -SchemaCompatible
```

With a pending change this selects `current`. Otherwise it selects `previous`. It pulls the saved digest pair, reruns runtime checks, starts the containers and repeats the smoke tests. Retain access to old digests. The operation can cause downtime. It skips the migration task, never reverses schema changes and never removes volumes. If recovery fails, preserve the state and stop the isolated services as described in [deployment](deployment.md).
