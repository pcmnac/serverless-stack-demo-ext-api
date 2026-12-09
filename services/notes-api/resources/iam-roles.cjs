'use strict';

/**
 * One IAM role per function, each with only the actions it needs (least privilege).
 * Referenced from serverless.yml as `${file(resources/iam-roles.cjs):roles}`; a function points at its role with `role: <Name>LambdaRole`.
 */
module.exports.roles = async ({ resolveVariable }) => {
  const service = await resolveVariable('self:service');
  const stage = await resolveVariable('sls:stage');
  const sstApp = await resolveVariable('self:custom.sstApp');
  const table = { 'Fn::ImportValue': `${sstApp}-ExtTableArn` };

  const access = {
    create: ['dynamodb:PutItem'],
    get: ['dynamodb:GetItem'],
    list: ['dynamodb:Query'],
    update: ['dynamodb:UpdateItem'],
    delete: ['dynamodb:DeleteItem'],
  };

  const resources = {};
  for (const [name, actions] of Object.entries(access)) {
    const logGroup = `arn:\${AWS::Partition}:logs:\${AWS::Region}:\${AWS::AccountId}:log-group:/aws/lambda/${service}-${stage}-${name}`;
    resources[`${name[0].toUpperCase()}${name.slice(1)}LambdaRole`] = {
      Type: 'AWS::IAM::Role',
      Properties: {
        AssumeRolePolicyDocument: {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { Service: 'lambda.amazonaws.com' },
              Action: 'sts:AssumeRole',
            },
          ],
        },
        Policies: [
          {
            PolicyName: `${service}-${stage}-${name}`,
            PolicyDocument: {
              Version: '2012-10-17',
              Statement: [
                {
                  Effect: 'Allow',
                  Action: ['logs:CreateLogStream', 'logs:PutLogEvents'],
                  Resource: [{ 'Fn::Sub': `${logGroup}:*` }],
                },
                {
                  // X-Ray has no resource-level permissions: `*` is the only possible value (AWS documentation).
                  Effect: 'Allow',
                  Action: ['xray:PutTraceSegments', 'xray:PutTelemetryRecords'],
                  Resource: ['*'],
                },
                { Effect: 'Allow', Action: actions, Resource: [table] },
              ],
            },
          },
        ],
      },
    };
  }
  return { Resources: resources };
};
