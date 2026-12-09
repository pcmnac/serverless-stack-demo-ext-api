import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import { context, event } from '../../../tests/helpers.js';

const charges = { create: vi.fn() };
vi.mock('stripe', () => ({
  default: vi.fn(function Stripe() {
    this.charges = charges;
  }),
}));

process.env.STRIPE_SECRET_KEY_PARAM = '/stripeSecretKey/test';
process.env.NOTE_PURCHASED_TOPIC_ARN =
  'arn:aws:sns:us-east-1:123456789012:dev-note-purchased';
const { main: billing } = await import('../billing.js');
const ssm = mockClient(SSMClient);
const sns = mockClient(SNSClient);

beforeEach(() => {
  ssm.reset();
  sns.reset();
  sns.on(PublishCommand).resolves({});
  charges.create.mockReset();
  ssm
    .on(GetParameterCommand)
    .resolves({ Parameter: { Value: 'sk_test_dummy' } });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('billing', () => {
  it('reads the key from SSM and charges the tiered amount', async () => {
    charges.create.mockResolvedValue({});
    const response = await billing(
      event({ body: { storage: 21, source: 'tok_visa' } }),
      context,
    );

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({ status: true });
    expect(charges.create).toHaveBeenCalledWith({
      source: 'tok_visa',
      amount: 4200,
      description: 'Scratch charge',
      currency: 'usd',
    });
    expect(ssm.commandCalls(GetParameterCommand)[0].args[0].input).toEqual({
      Name: '/stripeSecretKey/test',
      WithDecryption: true,
    });
  });

  it('publishes the purchase to the SNS topic', async () => {
    charges.create.mockResolvedValue({});
    await billing(event({ body: { storage: 2, source: 'tok_visa' } }), context);
    const input = sns.commandCalls(PublishCommand)[0].args[0].input;
    expect(input.TopicArn).toBe(process.env.NOTE_PURCHASED_TOPIC_ARN);
    expect(JSON.parse(input.Message)).toEqual({
      amount: 800,
      description: 'Scratch charge',
    });
  });

  it('still succeeds when only the notification fails (the card was charged)', async () => {
    charges.create.mockResolvedValue({});
    sns.on(PublishCommand).rejects(new Error('sns down'));
    const response = await billing(
      event({ body: { storage: 2, source: 'tok_visa' } }),
      context,
    );
    expect(response.statusCode).toBe(200);
    expect(console.error).toHaveBeenCalledOnce();
  });

  it('shows a declined card to the caller with 402', async () => {
    charges.create.mockRejectedValue(
      Object.assign(new Error('Your card was declined.'), {
        type: 'StripeCardError',
      }),
    );
    const response = await billing(
      event({ body: { storage: 1, source: 'tok_chargeDeclined' } }),
      context,
    );
    expect(response.statusCode).toBe(402);
    expect(JSON.parse(response.body).error).toBe('Your card was declined.');
  });

  it('hides other Stripe failures', async () => {
    charges.create.mockRejectedValue(
      new Error('Invalid API Key provided: sk_live_123'),
    );
    const response = await billing(
      event({ body: { storage: 1, source: 'tok' } }),
      context,
    );
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('sk_live');
  });

  it('validates the input before charging', async () => {
    for (const body of [
      { storage: 0, source: 'tok' },
      { storage: 1.5, source: 'tok' },
      { storage: 5 },
      {},
    ]) {
      expect((await billing(event({ body }), context)).statusCode).toBe(400);
    }
    expect(charges.create).not.toHaveBeenCalled();
    expect(sns.commandCalls(PublishCommand)).toHaveLength(0);
  });
});
