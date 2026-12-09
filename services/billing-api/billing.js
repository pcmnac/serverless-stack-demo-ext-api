import Stripe from 'stripe';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import handler, { getUserId, parseBody } from '../../libs/handler-lib.js';
import { calculateCost } from '../../libs/billing-lib.js';
import { HttpError, badRequest } from '../../libs/errors.js';
import { getStripeSecretKey } from '../../libs/stripe-key.js';
import { errorFields, logger } from '../../libs/logger.js';
import { traced } from '../../libs/aws-clients.js';

const sns = traced(new SNSClient({}));

export const main = handler(async (event, context) => {
  const userId = getUserId(event);
  const { storage, source } = parseBody(event);
  if (!Number.isInteger(storage) || storage < 1 || storage > 10000) {
    throw badRequest('"storage" must be an integer between 1 and 10000.');
  }
  if (typeof source !== 'string' || source.length === 0) {
    throw badRequest('"source" must be a payment token.');
  }

  const amount = calculateCost(storage);
  const description = 'Scratch charge';

  const stripe = new Stripe(await getStripeSecretKey());
  try {
    await stripe.charges.create({
      source,
      amount,
      description,
      currency: 'usd',
    });
  } catch (error) {
    // A declined card is the customer's problem and safe to show; anything else is ours.
    if (error?.type === 'StripeCardError')
      throw new HttpError(402, error.message);
    throw error;
  }
  logger.info('Charge created', { userId, storage, amount });

  // Tell the notify job. The customer has been charged, so a failed notification must not fail the request.
  try {
    await sns.send(
      new PublishCommand({
        TopicArn: process.env.NOTE_PURCHASED_TOPIC_ARN,
        Message: JSON.stringify({ amount, description }),
        MessageStructure: 'string',
      }),
    );
  } catch (error) {
    logger.error('Could not publish the purchase notification', {
      requestId: context?.awsRequestId,
      ...errorFields(error),
    });
  }

  return { status: true };
});
