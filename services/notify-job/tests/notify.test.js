import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import { main } from '../notify.js';

const sns = mockClient(SNSClient);
const record = (message) => ({
  Sns: { MessageId: 'm1', Message: JSON.stringify(message) },
});

beforeEach(() => {
  sns.reset();
  sns.on(PublishCommand).resolves({});
  process.env.ADMIN_PHONE_NUMBER = '+15555550100';
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('notify', () => {
  it('texts the administrator once per purchase', async () => {
    const result = await main({
      Records: [record({ amount: 4200, description: 'Scratch charge' })],
    });
    expect(result).toEqual({ status: true });
    expect(sns.commandCalls(PublishCommand)[0].args[0].input).toEqual({
      PhoneNumber: '+15555550100',
      Message: 'Charged 4200 for Scratch charge',
    });
  });

  it('skips a malformed message instead of texting garbage', async () => {
    await main({ Records: [record({ amount: 'lots', description: 5 })] });
    expect(sns.commandCalls(PublishCommand)).toHaveLength(0);
  });

  it('refuses to run without a valid phone number', async () => {
    process.env.ADMIN_PHONE_NUMBER = '';
    await expect(
      main({ Records: [record({ amount: 1, description: 'x' })] }),
    ).rejects.toThrow(/ADMIN_PHONE_NUMBER/);
  });
});
