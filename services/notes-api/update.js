import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import handler, { getUserId, parseBody } from '../../libs/handler-lib.js';
import dynamoDb from '../../libs/dynamodb-lib.js';
import { badRequest, notFound } from '../../libs/errors.js';

export const main = handler(async (event) => {
  const data = parseBody(event);
  for (const field of ['content', 'attachment']) {
    if (
      data[field] !== undefined &&
      data[field] !== null &&
      typeof data[field] !== 'string'
    ) {
      throw badRequest(`"${field}" must be a string.`);
    }
  }

  try {
    await dynamoDb.update({
      TableName: process.env.TABLE_NAME,
      Key: { userId: getUserId(event), noteId: event.pathParameters.id },
      UpdateExpression: 'SET content = :content, attachment = :attachment',
      // Only update notes that exist (do not create one by updating an unknown id).
      ConditionExpression: 'attribute_exists(noteId)',
      ExpressionAttributeValues: {
        ':attachment': data.attachment || null,
        ':content': data.content || null,
      },
    });
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) throw notFound();
    throw error;
  }
  return { status: true };
});
