import handler, { getUserId } from '../../libs/handler-lib.js';
import dynamoDb from '../../libs/dynamodb-lib.js';
import { notFound } from '../../libs/errors.js';

export const main = handler(async (event) => {
  const result = await dynamoDb.get({
    TableName: process.env.TABLE_NAME,
    Key: { userId: getUserId(event), noteId: event.pathParameters.id },
  });
  if (!result.Item) throw notFound();
  return result.Item;
});
