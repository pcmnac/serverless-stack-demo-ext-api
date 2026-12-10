# 0004. Offline CI and security scanning

- Status: Accepted
- Date: 2026-12-09

## Context

The repo deploys to AWS and uses Stripe, but a public repo should not hold cloud credentials, and checks should be reproducible by anyone.

## Decision

- `ci.yml` runs on push to `main` and on pull requests: Node 24, `npm ci`, `npm run check`, `npm audit`. `check` is lint,
  format check, tests and `osls package` for each service, all offline. A `dependency-review` job runs on pull requests.
- No deploy job and no AWS credentials in CI; the `deploy:*` scripts are manual.
- `codeql.yml`: CodeQL on push to `main`, pull requests and weekly.
- Every GitHub Action is pinned by commit SHA with a `# vX.Y.Z` comment, with `contents: read` permissions.

## Consequences

- CI proves that the services package and tests pass, not that a deploy works.
- Action upgrades arrive as Dependabot PRs.
