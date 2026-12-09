import handler, { getUserId } from '../../libs/handler-lib.js';
import dynamoDb from '../../libs/dynamodb-lib.js';

export const main = handler(async (event) => {
  const result = await dynamoDb.query({
    TableName: process.env.TABLE_NAME,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': getUserId(event) },
  });
  return result.Items;
});
