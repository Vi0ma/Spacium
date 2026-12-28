# Packaging and image identity

The package job runs Docker Buildx on Ubuntu after the gate. It loads two Linux images into the runner's Docker engine. The build context is the root checkout, filtered by the existing `.dockerignore`. There are separate GitHub Actions layer caches for `api` and `web`. The pinned base images and lockfiles remain unchanged.

| Target | Build path | Local runner tag |
| --- | --- | --- |
| `api` | Maven packages the application, then Java 21 runs it as UID 10001 | `ghcr.io/vi0ma/spacium-api:sha-<40-hex-sha>` |
| `web` | Node installs locked dependencies, tests and builds, then Caddy serves the externalized theme bootstrap and bundle | `ghcr.io/vi0ma/spacium-web:sha-<40-hex-sha>` |

CI downloads only the same run's `verified-jar` and `frontend-results` artifacts after the quality gate. The frontend job runs the production theme bootstrap before upload. [Buildx named contexts](https://docs.docker.com/reference/cli/docker/buildx/build/#build-context) override the `server` and `client` stages with the verified outputs at their original paths. This avoids fetching Maven and npm dependencies twice. The runner extracts the packaged JAR and site from stopped containers and compares them byte for byte with the artifacts before starting Compose.

Normal builds without those contexts still use the original Dockerfile stages listed above. The standalone API packaging stage omits tests, so run the separate CI checks first.

To reproduce Path A on a disposable Linux Docker host with Compose supporting `!override`, use a clean checkout and run

```bash
set -eu
sha=$(git rev-parse HEAD)
for target in api web; do
  docker buildx build --load --target "$target" \
    --label org.opencontainers.image.source=https://github.com/Vi0ma/Spacium \
    --label "org.opencontainers.image.revision=$sha" \
    -t "ghcr.io/vi0ma/spacium-$target:sha-$sha" .
done
python3 -u scripts/devops/delivery.py validate "$sha"
```

A registry-shaped tag alone proves only that the image was named. The validator checks source and revision on both local images. A qualifying release saves precisely those tags with `docker save` after validation. The intentionally broken rehearsal image is excluded. The one-day Actions artifact is scoped to the run and attempt. Rerun the entire workflow if a new attempt needs that archive.
