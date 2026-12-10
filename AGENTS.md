# AGENTS.md

Backend of the extended Serverless Stack notes demo: three independently deployable osls (Serverless Framework fork) services on
AWS Lambda: `notes-api`, `billing-api` (Stripe, SNS publish) and `notify-job` (SNS-triggered SMS). They import exports from
`serverless-stack-demo-ext-resources`.

## Layout

- `services/<name>/`: `serverless.yml`, handlers, `schemas/`, `resources/` (IAM, API Gateway responses), `events/`, `tests/`.
- `libs/`: shared code (response wrapper, DynamoDB client, Stripe key from SSM, X-Ray wrapper, logger, errors).
- `serverless.common.yml`: settings shared by the services (stage, imported stack, CORS origin, log retention, esbuild).
- `tests/`: tests for the shared libs.
- `.github/workflows/`: `ci.yml` (check, audit, dependency review) and `codeql.yml`.
- `docs/adr/`: decision records.

## Commands

- `npm ci`: install (npm, `package-lock.json`).
- `npm run check`: lint, format check, tests, `osls package` for the three services. Offline, no AWS credentials. This is what CI runs.
- `npm run lint`, `npm run format` (writes), `npm run format:check`, `npm test`, `npm run package`.
- `npm run deploy:notes-api|billing-api|notify-job` do real AWS deploys: never run them unless asked.

## Conventions

- Every dependency is an exact version. `.npmrc`: `save-exact`, `ignore-scripts`, `engine-strict`, `audit-level=high`, `min-release-age=3`.
- Node >= 22 (`engines`); Lambda runtime Node.js 24 on arm64, AWS SDK v3, esbuild (ESM).
- GitHub Actions are pinned by commit SHA with a `# vX.Y.Z` comment.
- Dependabot commits use the `⬆️` prefix; `eslint` and `@eslint/js` are grouped.
- One IAM role per function with only the actions it needs; bodies are validated by API Gateway schemas and in handlers.
- Deploy order is notes-api, billing-api, notify-job (each imports the previous one's outputs).

## Do not

- Do not add `^`/`~` ranges, loosen `.npmrc`, or switch package manager.
- Do not commit secrets or `.env` files. Stripe keys live in SSM (`/stripeSecretKey/test|live`); the admin phone comes from `ADMIN_PHONE_NUMBER`.
- Do not add AWS credentials or deploy steps to CI.
- Do not widen IAM permissions or set CORS to `*`; keep it on `CORS_ORIGIN`.
- Do not push to `main`; open a PR.
