/** Builds an API Gateway REST proxy event like the ones in ../mocks. */
export function event({ body, id, userId = 'us-east-1:user-1' } = {}) {
  return {
    httpMethod: 'POST',
    resource: '/notes',
    body:
      body === undefined
        ? null
        : typeof body === 'string'
          ? body
          : JSON.stringify(body),
    pathParameters: id ? { id } : null,
    requestContext: { identity: userId ? { cognitoIdentityId: userId } : {} },
  };
}

export const context = { awsRequestId: 'req-1' };
