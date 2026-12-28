# Professor demonstration · 6 minutes

Use a completed run for playback. A fresh build can take longer than the presentation. Never project a terminal containing secrets, a full Compose config or a demo password.

## 1 · Source and triggers

Open [Vi0ma/Spacium](https://github.com/Vi0ma/Spacium), choose [devops/spacium-ci-cd](https://github.com/Vi0ma/Spacium/tree/devops/spacium-ci-cd) and open `.github/workflows/ci.yml`. From the DevOps checkout run

```powershell
git branch --show-current
git rev-parse HEAD
git diff --name-only origin/main...HEAD
```

Expect the dedicated branch, a 40-character commit and DevOps-only paths. Point to PRs targeting main, pushes to this branch and manual dispatch. Use the [architecture diagram](architecture.md) to distinguish the two environments.

## 2 · Green or blocked

Open [Actions](https://github.com/Vi0ma/Spacium/actions/workflows/ci.yml) and choose a completed validation from the [evidence matrix](evidence.md). Show both summaries and the Maven line reporting migrations to v10. Check the result artifacts and, on the latest workflow, the verified JAR and packaged-byte comparison. Open **Quality gate** and show `Frontend success | Backend success`. Explain that the next job needs this result.

## 3 · Package and exercise failure

Show **Build api** and **Build web**. Match the commit in the tag and OCI revision. In **Production Compose** look for these lines in order.

```text
Runtime grants and FORCE RLS verified. Waiting for API and Web
Healthy: TLS, demo gate, SPA, private API/DB, Spring authentication and CSRF
Restart passed: same user and organization
Failed release detected: invalid SPA despite healthy container
Rollback passed: original Web image, user and organization restored
Stopped isolated stack. Volumes expire with hosted runner
```

Show that publishing is skipped. The broken image is a controlled test fixture. Explain why the health probe and the page test serve different purposes.

## 4 · Release decision and operator action

If an approved publication exists, show the two verified registry digests in the successful release summary and the package pages. Use the [deployment commands](deployment.md) only on an authorized demo machine. Expect `Accepted <sha> at https://localhost:28443` and three healthy containers. Use [rollback](rollback.md) only with compatible schema and known-good history.

Without a published pair, show the hosted deployment and recovery logs instead. Demonstrate local safeguards without touching Docker.

```powershell
python -B scripts/devops/test_delivery.py
powershell.exe -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File .\scripts\devops\deploy-local.ps1 -Release invalid -ApiDigest invalid -WebDigest invalid
```

Expect three passing mocked tests followed by a deliberate parameter validation error. Conclude by distinguishing automated CI, hosted deployment validation, authorized registry publication and manual local delivery.
