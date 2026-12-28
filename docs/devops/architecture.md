# Delivery architecture

```mermaid
flowchart LR
    dev[Developer] --> git[GitHub]
    git --> ci[GitHub Actions CI]
    ci --> fe[Vitest and TypeScript]
    ci --> be[Maven and PostgreSQL 17]
    fe --> gate[Quality gate]
    be --> gate
    gate --> build[Docker Buildx]
    build --> check[Disposable Compose validation]
    check -->|PR or branch push| endrun[Stop and discard runner]
    check -->|Reviewed main dispatch| pkg[GHCR]
    pkg -->|Approved digests| cd[Controlled CD]
    cd --> env[SPACIUM localhost demo]
```

Each job receives a fresh GitHub-hosted Ubuntu runner. Only a qualifying dispatch transfers an image archive between jobs. The publisher never checks out the repository or runs a built image.

```mermaid
flowchart TB
    client[Local HTTPS client] -->|127.0.0.1 port 28443| web[Caddy and static bundle]
    web -->|Private proxy network| api[Spring Boot production]
    api -->|spacium_runtime| db[(PostgreSQL 17)]
    api --> glb[(Furniture volume)]
    provision[First boot provisioning] -->|operator| db
    migrate[Flyway task] -->|spacium_migrator| db
    verify[Privilege checks] -->|spacium_runtime| db
    db --> pg[(PostgreSQL volume)]
```

The CI database for Maven is independent of both Compose stacks. Each release environment has its own project name, database, uploads, Caddy data and configuration volumes.
