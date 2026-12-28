# Deployment runbook

## Path A · disposable hosted stack

The package job runs `python3 -u scripts/devops/delivery.py validate "$GITHUB_SHA"` on the runner that loaded both images. [Reproduce the build](docker-packaging.md) on a disposable Docker host only. Validation reserves loopback port 28443.

[compose.devops.yml](../../compose.devops.yml) overlays [compose.production.yml](../../compose.production.yml), removes build directives, replaces image references, and publishes just HTTPS. A new `spacium-check-<random>` project receives separate networks and volumes. The validator generates operator, migrator, runtime and gate credentials, validates the resolved configuration privately, and runs the production provision, migrate and verify tasks.

After Compose reports healthy services, the client trusts only the Caddy root retrieved from that container. It checks the gate, production HTML, unauthenticated API denial, CSRF rejection and secure session cookie. It registers a synthetic user, stops and starts all three services, signs in again, and compares user and organization IDs. It then runs the [failure drill](rollback.md). Cleanup calls `down` without deleting volumes. The hosted VM expires with its storage.

These are TLS and HTTP integration checks. They do not run a WebGL browser. A visual Studio demonstration requires a browser with WebGL, approved local TLS trust and a demo login.

## Path B · explicit Windows installation

Use a trusted release checkout with Python 3.11+, PowerShell and local Docker Desktop running Linux containers. Use Compose 2.24.4+ with `!override` support, local named-pipe context, available TCP port 28443, and read access to both GHCR packages. Do not start a shared Docker daemon if this would restart a personal environment. Do not run the script from an untrusted PR.

From the repository root, take the commit and two distinct image digests from the same verified [release summary](release-management.md).

```powershell
$version = Read-Host 'Full approved SHA'
$api = Read-Host 'API sha256 digest including prefix'
$web = Read-Host 'Web sha256 digest including prefix'
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\devops\deploy-local.ps1 -Release $version -ApiDigest $api -WebDigest $web
```

This invocation scopes script policy to the child process. Follow any enforced machine policy. The wrapper serializes operations and calls [delivery.py](../../scripts/devops/delivery.py). It pulls both immutable references, validates their source and revision, provisions only on first installation, runs Flyway on updates, verifies runtime access and waits for health and HTTPS checks. Normal operator acceptance does not create an account.

Look for `Accepted <sha> at https://localhost:28443`. The site uses Caddy's own local CA. No system trust store is modified. For a browser demo, verify and trust that project CA only in a dedicated test profile. Do not ignore certificate failures. The outer username is `demo`. Read the local gate password privately and then use a separate SPACIUM account.

```powershell
$state = Join-Path $env:LOCALAPPDATA 'SpaciumDevOps'
$project = (Get-Content (Join-Path $state 'releases.json') -Raw | ConvertFrom-Json).project
docker ps --filter "label=com.docker.compose.project=$project" --format "{{.Names}} {{.Status}} {{.Ports}}"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\devops\deploy-local.ps1 -Stop
```

The private directory holds `private.env`, `gate.txt`, `provisioned` and `releases.json`. Restrict it to the operator account and back it up securely with the database and furniture volume. Preserve the directory and project name between updates. Reuse the deploy command with the approved pair to start again. Stop leaves volumes in place. This is manual continuous delivery. GitHub has no route or runner on the PC.
