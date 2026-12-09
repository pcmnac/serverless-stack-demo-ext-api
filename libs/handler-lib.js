import { HttpError } from './errors.js';
import { errorFields, logger } from './logger.js';

/** Only the configured browser origin may read the responses (see CORS_ORIGIN in serverless.yml). */
const responseHeaders = () => ({
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN ?? '',
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
});

/** The caller's Cognito identity id (set by API Gateway for `aws_iam` routes). */
export function getUserId(event) {
  const userId = event.requestContext?.identity?.cognitoIdentityId;
  if (!userId) throw new HttpError(403, 'Forbidden.');
  return userId;
}

/** Parses the JSON request body; a missing or malformed body is a 400. */
export function parseBody(event) {
  try {
    const body = JSON.parse(event.body ?? '');
    if (body === null || typeof body !== 'object' || Array.isArray(body))
      throw new Error('not an object');
    return body;
  } catch {
    throw new HttpError(400, 'The request body must be a JSON object.');
  }
}

/**
 * Wraps a handler body: it returns data, we turn it into an API Gateway proxy response.
 * Errors that are HttpErrors keep their status and message; anything else is logged and answered with a generic 500.
 */
export default function handler(lambda) {
  return async function (event, context) {
    let body;
    let statusCode = 200;
    try {
      body = await lambda(event, context);
    } catch (error) {
      if (error instanceof HttpError) {
        statusCode = error.statusCode;
        body = { error: error.message };
      } else {
        logger.error('Unhandled error', {
          requestId: context?.awsRequestId,
          route: `${event.httpMethod} ${event.resource}`,
          ...errorFields(error),
        });
        statusCode = 500;
        body = { error: 'Internal server error.' };
      }
    }
    return {
      statusCode,
      body: JSON.stringify(body),
      headers: responseHeaders(),
    };
  };
}
