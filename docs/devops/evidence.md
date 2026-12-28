# Sprint 1 validation record

The clean worktree started from `origin/main` at `0f97958869f004ec9a9388d31b477789aa3fcc50`. The original checkout remained on `feature/final-product-polish-chat` at `0318ba1658c6fc70d9b51f70bdf168cc20245e22` with its unrelated untracked work. No application source or original production configuration was edited.

[First CI run](https://github.com/Vi0ma/Spacium/actions/runs/52406148943) validated commit `4fce1f8`. [Full workflow run](https://github.com/Vi0ma/Spacium/actions/runs/52406655007) tested `ed0eda736cee6ca7f41fe2cba724f1499b2cb56f`. Results below refer to these specific runs or explicitly named local checks. The [branch history](https://github.com/Vi0ma/Spacium/actions/workflows/ci.yml?query=branch%3Adevops%2Fspacium-ci-cd) lists subsequent revisions.

| Test | Execution method | Expected result | Actual result | Evidence location |
| --- | --- | --- | --- | --- |
| Frontend | `npm ci`, Vitest, `npm run build` | All tests and build pass | 230 tests in 36 suites, zero failed or skipped. TypeScript and Vite passed. Local Vite reported a chunk-size warning. | [Frontend job](https://github.com/Vi0ma/Spacium/actions/runs/52406655007/job/162108197769) |
| Backend | `mvn -B -ntp clean verify` | All suites pass | 190 tests in 19 suites, zero failures, errors or skips | [Java job](https://github.com/Vi0ma/Spacium/actions/runs/52406655007/job/162108198298) |
| PostgreSQL security | Provision, Flyway, `deploy/verify.sql` | Restricted pool and enforced policies | 10 migrations through v10, runtime and FORCE RLS verified | Same Java job |
| Quality gate | Both job results | Allow packaging only on success | Passed | [Gate](https://github.com/Vi0ma/Spacium/actions/runs/52406655007/job/162109049766) |
| Buildx | Production API and Web targets | Both load successfully | Both built | [Packaging job](https://github.com/Vi0ma/Spacium/actions/runs/52406655007/job/162109086637) |
| Deployment | Production Compose with fresh project and credentials | Private DB/API, secure HTTPS, healthy services | Passed TLS, Basic gate, SPA, API denial, CSRF and secure cookie checks | Packaging job, Production Compose step |
| Restart | Register, stop and start DB/API/Web, log in | User and organization persist | Both IDs matched | Same step, `Restart passed` |
| Failure and rollback | Deploy deliberately broken Web page, restore original | Reject bad release and recover identity | Detected invalid SPA despite healthy container. Original restored, login passed and stack stopped | Same step, `Failed release detected` and `Rollback passed` |
| Registry control | Feature push | Publishing skipped | Skipped. No GHCR publication or readback claimed | [Workflow graph](https://github.com/Vi0ma/Spacium/actions/runs/52406655007) |
| Local safeguards | PowerShell invalid input and `python -B scripts/devops/test_delivery.py` | Reject bad input and select safe rollback | Invalid SHA rejected. Three mocked operator tests passed | Reproduce with [demo commands](demo-script.md) |
| Workflow and Compose syntax | actionlint 1.7.12, PowerShell parser, private Compose config preflight | No errors, only loopback HTTPS | Passed on Windows with Compose v5.0.2 | [Workflow](../../.github/workflows/ci.yml) and [Compose overlay](../../compose.devops.yml) |

## What the run proves

The hosted runner validated both local tags with `sha-ed0eda736cee6ca7f41fe2cba724f1499b2cb56f` and matching OCI revisions. The registry-shaped names are local build identifiers. Actions listed `frontend-results` and `backend-results` artifacts, subject to five-day retention.

The [subsequent branch validation](https://github.com/Vi0ma/Spacium/actions/runs/52407943078) also passed. On the [PR's first attempt](https://github.com/Vi0ma/Spacium/actions/runs/52407991605/job/162113513957) Maven Central returned HTTP 429 while the Dockerfile fetched the Spring Boot parent again. CI now reuses the verified JAR and frontend artifacts with Buildx and compares the resulting files. Check the latest [PR checks](https://github.com/Vi0ma/Spacium/pull/3/checks) for this revision.

CI and the disposable deployment were executed. The Windows installation and real registry release were not executed. Docker Desktop was stopped and was left untouched. The public main branch reported no protection at audit time. Enable the [release prerequisites](release-management.md) before requesting publication. The restart and rollback drill verified PostgreSQL identity data. It did not upload a GLB or run an interactive browser.
