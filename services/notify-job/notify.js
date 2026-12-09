import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import { logger } from '../../libs/logger.js';
import { traced } from '../../libs/aws-clients.js';

const sns = traced(new SNSClient({}));

/** SNS-triggered: texts the administrator about each purchase published by the billing service. */
export async function main(event) {
  const phoneNumber = process.env.ADMIN_PHONE_NUMBER;
  if (!/^\+[1-9]\d{6,14}$/.test(phoneNumber ?? '')) {
    throw new Error(
      'ADMIN_PHONE_NUMBER must be set in E.164 format (see .env.example).',
    );
  }

  for (const record of event.Records) {
    const { amount, description } = JSON.parse(record.Sns.Message);
    if (!Number.isInteger(amount) || typeof description !== 'string') {
      logger.warn('Ignoring a malformed purchase message', {
        messageId: record.Sns.MessageId,
      });
      continue;
    }
    await sns.send(
      new PublishCommand({
        PhoneNumber: phoneNumber,
        Message: `Charged ${amount} for ${description}`,
      }),
    );
  }

  return { status: true };
}
