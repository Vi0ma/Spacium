# Controlled GHCR release

The repository uses one workflow so tests, builds, smoke checks and publishing share one revision. Feature pushes and pull requests cannot enter the publish job. A manual dispatch with an empty input only validates.

## Enable once, after code review

1. Merge the reviewed workflow through the repository's usual approval process. GitHub requires the workflow to exist on the default branch for [manual dispatch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch).
2. Protect `main` with required pull requests, current approvals and both the quality gate and packaging check. Review workflow and deployment script changes carefully. Disallow force pushes and restrict bypass privileges.
3. Under **Settings → Environments**, create `ghcr-release`, allow only the `main` branch, require a trusted reviewer and prevent self-review. Configure these [environment protections](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) explicitly before releasing. A workflow environment name alone does not enforce approval.
4. Keep the default token read-only. Allow the pinned actions and the publishing job's `packages: write` grant. If an existing package rejects writes, open its **Package settings → Manage Actions access**, add `Vi0ma/Spacium` and grant **Write**. Check owner package-creation policy for a first push. See [GitHub package access](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility). No publishing PAT is configured.

## Publish an approved pair

From a trusted checkout, identify the current remote main commit.

```powershell
git fetch origin main
git rev-parse origin/main
```

In **Actions → SPACIUM delivery → Run workflow**, choose `main` and paste the full lowercase SHA into `release_sha`. The gate checks the protected canonical repository, branch and SHA. It selects a merged main PR whose merge commit matches the release. Its final head must have an approval from a different owner, member or collaborator. Direct pushes and missing review evidence fail this check.

Review the CI and Compose results before approving the environment. Publishing runs on a fresh runner with no checkout. It checks the remote branch tip again before login, loads the tested pair, pushes SHA tags with the built-in token, resolves registry digests, pulls by digest and compares image IDs. Use the **successful run summary** as the source of the two approved digests. Retain them with the commit and run URL.

The two registry writes are sequential. If either fails, withhold the entire release. A SHA tag can be reassigned, so local deployments require digest pins. No `latest` tag, GitHub Release, visibility change or automatic deployment is made. Private packages require existing local read access. Keep login credentials out of the script.
