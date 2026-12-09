import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm';
import { traced } from './aws-clients.js';

const ssm = traced(new SSMClient({}));
let cached;

/** The Stripe secret key lives in SSM Parameter Store (SecureString); it is read once per container. */
export function getStripeSecretKey() {
  cached ??= ssm
    .send(
      new GetParameterCommand({
        Name: process.env.STRIPE_SECRET_KEY_PARAM,
        WithDecryption: true,
      }),
    )
    .then((result) => result.Parameter.Value)
    .catch((error) => {
      cached = undefined;
      throw error;
    });
  return cached;
}
