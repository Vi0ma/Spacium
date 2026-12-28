# SPACIUM delivery · Sprint 1

[Actions](https://github.com/Vi0ma/Spacium/actions/workflows/ci.yml) · [Validation evidence](evidence.md) · [Professor demo](demo-script.md)

One [workflow](../../.github/workflows/ci.yml) ties each Docker build to the exact source that passed both test jobs. It exercises a disposable production stack on GitHub-hosted Linux. Publishing requires a separate decision on reviewed, protected main. A Windows operator chooses when to install a verified image pair on localhost.

| Question | Guide |
| --- | --- |
| Which machines and credentials are involved? | [Architecture](architecture.md) and [security](security.md) |
| Which checks block delivery? | [Continuous integration](ci-pipeline.md) |
| How are the API and Web images identified? | [Packaging](docker-packaging.md) |
| Who can publish? | [Release management](release-management.md) |
| How do I start, stop or recover a demo? | [Deployment](deployment.md) and [rollback](rollback.md) |

The original PFA and Funnel deployment remain outside this workflow. No cloud account, paid server or personal runner is needed. Check the evidence page before presenting a release or deployment as completed.
