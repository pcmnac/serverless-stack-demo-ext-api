# 0003. Node 24, AWS SDK v3 and least-privilege services

- Status: Accepted
- Date: 2026-12-09

## Context

The services ran on Node.js 12 with aws-sdk v2 and `serverless-bundle` (Webpack), had wide IAM permissions, CORS `*`, and a
local multi-service proxy (`startServer`) built on serverless-offline 5.

## Decision

- Lambda runtime Node.js 24 on arm64, AWS SDK v3 (modular clients), esbuild with ESM output; X-Ray kept through `aws-xray-sdk-core`.
- One least-privilege IAM role per function. Two documented `*` resources remain: X-Ray (no resource-level permissions) and
  `sns:Publish` for texting a phone number (SNS offers no ARN for it).
- CORS limited to `CORS_ORIGIN`, also on API Gateway 4XX/5XX responses; request bodies validated by JSON schemas in API Gateway and again in handlers.
- Caller errors return 400/403/404 (402 for declined cards); unexpected errors return a generic 500 and are logged as JSON.
- A failed SNS notification no longer fails an already-charged purchase.
- The local proxy was removed; shared stage settings moved into `serverless.common.yml`.
- Tests: Vitest with `aws-sdk-client-mock`, Stripe mocked.

## Consequences

- Behavior changed for clients: error status codes and messages, CORS, upper-case env var names (`TABLE_NAME`, `NOTE_PURCHASED_TOPIC_ARN`).
- There is no local run of the stack; it cannot resolve the CloudFormation `!ImportValue`s without AWS.
- Deploys need the resources repo deployed first and `ADMIN_PHONE_NUMBER` set for `notify-job`.
