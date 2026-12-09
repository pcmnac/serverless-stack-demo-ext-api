import { captureAWSv3Client } from 'aws-xray-sdk-core';

/**
 * Adds X-Ray tracing to an AWS SDK v3 client. Only inside Lambda (where the active-tracing segment exists):
 * unit tests and local scripts get the plain client.
 */
export function traced(client) {
  return process.env.AWS_LAMBDA_FUNCTION_NAME
    ? captureAWSv3Client(client)
    : client;
}
