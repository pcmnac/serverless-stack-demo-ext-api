import { randomUUID } from 'node:crypto';
import handler, { getUserId, parseBody } from '../../libs/handler-lib.js';
import dynamoDb from '../../libs/dynamodb-lib.js';
import { badRequest } from '../../libs/errors.js';

export const main = handler(async (event) => {
  const data = parseBody(event);
  if (typeof data.content !== 'string' || data.content.length === 0) {
    throw badRequest('"content" must be a non-empty string.');
  }
  if (data.attachment != null && typeof data.attachment !== 'string') {
    throw badRequest('"attachment" must be a string.');
  }

  const item = {
    // Users are identified by their Cognito Identity Pool id.
    userId: getUserId(event),
    noteId: randomUUID(),
    content: data.content,
    attachment: data.attachment,
    createdAt: Date.now(),
  };
  await dynamoDb.put({ TableName: process.env.TABLE_NAME, Item: item });
  return item;
});
