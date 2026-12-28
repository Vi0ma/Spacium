# Security boundaries

## GitHub

- Jobs run on GitHub-hosted Ubuntu. No `pull_request_target`, PR secrets, personal self-hosted runner or privileged follow-up triggered by PR artifacts.
- The workflow defaults to `contents: read`. The gate also reads pull requests. Only the manual publisher requests `packages: write`. Checkouts disable credential persistence. External actions use full upstream commit IDs. Review updated pins before adoption. See [GitHub's secure-use guidance](https://docs.github.com/en/actions/reference/security/secure-use).
- A same-run image archive is created only for an eligible release. Publishing never executes the archived application or checks out a contributor's code. The token is supplied over standard input and discarded on exit.
- Branch review, environment review and package access require administrator configuration. Follow [release management](release-management.md). Repository writers can change workflows, so restrict write access and require independent review of pipeline changes.
- Read release digests only from an approved successful workflow. OCI labels identify a revision but are not signatures. Image signing and vulnerability scanning are outside this implementation.

## Database and runtime

The backend runner generates and masks three independent values before use. Its administrative role supports test fixtures, while application connections remain restricted. The production API receives just the runtime password. Flyway runs in a separate task with validation enabled and cleaning disabled. The existing verification SQL checks grants, FORCE RLS, invisible cross-tenant rows and chat immutability. Authentication, CSRF and secure cookies remain enabled.

Compose uses an explicit private configuration and a scoped project. Its only published socket is HTTPS on IPv4 loopback. The existing API runs as a non-root user with a read-only root filesystem, dropped capabilities and separate writable uploads. Never point the DevOps scripts at PFA data or expose the demo using Funnel.

## Logs and operator access

Do not share raw Surefire reports, expanded Compose configuration, environment files, gate passwords, cookies, Docker inspect output or dumps. The delivery helper captures command output privately. CI archives counts, the compiled frontend and the verified application JAR with limited retention. Never embed secrets in Vite variables or application resources.

The Windows operator state contains plaintext secrets protected by the local account's filesystem permissions. Limit Docker administrative access and private-directory access. Never commit that directory. A lost configuration requires verified recovery, not reprovisioning an existing cluster.
