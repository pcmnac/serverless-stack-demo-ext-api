# 0001. Exact pins and npm supply-chain settings

- Status: Accepted
- Date: 2026-12-09

## Context

The repo had four `package.json` files (root plus one per service) with version ranges and per-service lockfiles.
Malicious npm releases are usually yanked within hours, and dependency lifecycle scripts run arbitrary code on install.

## Decision

- One root `package.json`; every dependency is an exact version; `package-lock.json` is committed and CI uses `npm ci`.
- `.npmrc`: `save-exact=true`, `ignore-scripts=true`, `engine-strict=true`, `audit-level=high`, `min-release-age=3`.
- npm stays the package manager (owner decision). `engines.node` is `>=22.0.0`; `packageManager` pins npm.
- Dependabot moves pins weekly with a 3-day cooldown (7 days for npm majors); `eslint` and `@eslint/js` are grouped.

## Consequences

- Every version change is a reviewable diff.
- A package that needs an install script must be rebuilt explicitly and documented.
- Remaining low/moderate advisories are in transitive dev dependencies of `osls` and `serverless-esbuild`; they are not shipped to Lambda and do not fail `audit-level=high`.
