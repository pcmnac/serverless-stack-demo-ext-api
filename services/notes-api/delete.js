import handler, { getUserId } from '../../libs/handler-lib.js';
import dynamoDb from '../../libs/dynamodb-lib.js';

export const main = handler(async (event) => {
  await dynamoDb.delete({
    TableName: process.env.TABLE_NAME,
    Key: { userId: getUserId(event), noteId: event.pathParameters.id },
  });
  return { status: true };
});
