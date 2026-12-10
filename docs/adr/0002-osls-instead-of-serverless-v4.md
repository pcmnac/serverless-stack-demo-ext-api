# 0002. osls instead of Serverless Framework v4

- Status: Accepted
- Date: 2026-12-09

## Context

Serverless Framework v4 requires a login (and a licence for larger organizations). That does not fit an open demo, and
`serverless print` or `package` cannot run in CI without credentials.

## Decision

Use `osls` 4.10.0 (Open Serverless, MIT), the community fork that continues the v3 line: same `serverless.yml`, no login.
Bundling uses `serverless-esbuild`.

## Consequences

- `osls package` runs offline for all three services and CI needs no credentials.
- Moving to official Serverless v4 later is a dependency swap plus adapting `frameworkVersion`.
- The project depends on a community fork for its deploy tool.
