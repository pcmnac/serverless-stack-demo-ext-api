# serverless-stack-demo-ext-api

The backend of the extended "notes" demo from the [Serverless Stack](https://sst.dev) (SST) tutorial, as three independently deployable [Serverless Framework](https://www.serverless.com/framework) services on AWS Lambda. It backs a notes app where signed-in users keep private notes (with optional file attachments) and can buy storage with Stripe.

How the four repos fit together:

1. [`serverless-stack-demo-ext-resources`](https://github.com/pcmnac/serverless-stack-demo-ext-resources) deploys the infrastructure (DynamoDB table, S3 uploads bucket, Cognito user and identity pools) and exports the table name/ARN and the authenticated role name.
2. **This repo** imports those exports and deploys the services below.
3. [`serverless-notes-client`](https://github.com/pcmnac/serverless-notes-client) is the React app that signs users in with Cognito and calls this API.
4. [`serverless-notes-api`](https://github.com/pcmnac/serverless-notes-api) is the earlier single-service version of the API.

## Services

| Service (`services/`) | Deploys                                     | Does                                                                                                                                                                                    |
| --------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `notes-api`           | REST API Gateway + 5 functions              | `POST /notes`, `GET /notes`, `GET/PUT/DELETE /notes/{id}`: a user's own notes in DynamoDB (partition key = the caller's Cognito identity id). Creates the REST API and exports its ids. |
| `billing-api`         | `POST /billing` on the same API + SNS topic | Charges the caller through Stripe (tiered price, see `libs/billing-lib.js`), then publishes the purchase to the `<stage>-note-purchased` topic.                                         |
| `notify-job`          | SNS-triggered function                      | Texts the administrator (`ADMIN_PHONE_NUMBER`) for each purchase.                                                                                                                       |

Every route uses API Gateway `aws_iam` authorization (credentials from the Cognito identity pool). Request bodies are validated by API Gateway with JSON schemas (`services/*/schemas/`) and again in the handlers. Errors are `{ "error": "..." }`; unexpected failures are logged (JSON lines) and answered with a generic 500. Active X-Ray tracing is on.

## Requirements

- Node.js 22 or newer and npm 11.
- To deploy only: an AWS account and credentials in your environment, the resources repo deployed for the same stage. `npm run check` needs none.

## Install

```bash
npm ci
```

## Usage

1. Deploy [the resources repo](https://github.com/pcmnac/serverless-stack-demo-ext-resources) for your stage.
2. Create the Stripe keys in SSM Parameter Store as SecureStrings (never in this repo): `/stripeSecretKey/test` (used by every stage except `prod`) and `/stripeSecretKey/live` (`prod`).
3. Export the variables of [`.env.example`](./.env.example) (`CORS_ORIGIN`, `ADMIN_PHONE_NUMBER`) and deploy in order, because each service imports the previous one's outputs:

```bash
npm run deploy:notes-api -- --stage dev
npm run deploy:billing-api -- --stage dev
npm run deploy:notify-job -- --stage dev
```

### Serverless Framework: osls

Serverless Framework v4 needs a login (and a licence for larger organizations), which does not fit an open demo and cannot run in CI without credentials. This repo uses [**osls**](https://github.com/oss-serverless/osls) (Open Serverless, MIT), the maintained community fork that continues the v3 line: same `serverless.yml`, no login. If you prefer the official v4, swap the dev dependency and adapt `frameworkVersion`.

### Stage handling

`--stage dev` (default) and `--stage prod` map to the resources stacks `dev-notes-ext-infra` and `prod-notes-ext-infra`; any other stage name reuses the `dev` resources. Log retention is 14 days (90 for `prod`).

## Scripts

| Script                     | What it does                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm test`                 | Vitest: handlers with mocked AWS SDK v3 clients (`aws-sdk-client-mock`), Stripe mocked.                 |
| `npm run lint`             | ESLint (flat config).                                                                                   |
| `npm run format`           | Prettier, writing changes (`format:check` only checks).                                                 |
| `npm run package`          | `osls package` for each service: bundles with esbuild and builds the CloudFormation templates, offline. |
| `npm run check`            | All of the above (what CI runs).                                                                        |
| `npm run deploy:<service>` | Real deploys: need AWS credentials; never run by CI.                                                    |

## Project layout

- `libs/`: shared code (response wrapper, DynamoDB document client, Stripe key from SSM, X-Ray wrapper, logger, errors).
- `services/<name>/`: `serverless.yml`, one file per function, `schemas/`, `resources/` (one IAM role per function with only the actions it needs, API Gateway error responses with CORS), `events/` (sample events), `tests/`.
- `serverless.common.yml`: settings shared by the services (stage, imported stack name, CORS origin, log retention, esbuild).
- Runtime: Node.js 24 on arm64, AWS SDK v3, esbuild (ESM), CORS limited to `CORS_ORIGIN`.

## Supply-chain protections

- **No dependency install scripts.** `ignore-scripts=true` in `.npmrc`; nothing here needs one.
- **Exact versions, no ranges.** `save-exact=true`; every dependency entry is exact and `package-lock.json` is committed. CI installs with `npm ci`.
- **3-day quarantine.** `min-release-age=3` in `.npmrc`: npm refuses versions published less than 3 days ago.
- **Engines enforced.** `engine-strict=true` with `"engines": {"node": ">=22.0.0"}`; `packageManager` pins npm.
- **GitHub Actions pinned by SHA** (`uses: owner/repo@<sha> # vX.Y.Z`), `contents: read` permissions, CodeQL and dependency review on pull requests. No deploy job and no AWS credentials in CI.
- **Dependabot** (`.github/dependabot.yml`) bumps everything weekly with a 3-day cooldown.
- `npm audit` runs in CI and fails on high or critical advisories (`audit-level=high`).

## Documentation

[AGENTS.md](./AGENTS.md) (notes for coding agents), [docs/adr](./docs/adr/README.md) (decision records) and [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md).

## License

MIT, see [LICENSE](./LICENSE). The code derives from the Serverless Stack tutorial by Anomaly Innovations, whose copyright notice is kept; the modifications are by Paulo César Coutinho.
