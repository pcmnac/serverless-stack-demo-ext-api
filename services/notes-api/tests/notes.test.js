import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { context, event } from '../../../tests/helpers.js';

process.env.TABLE_NAME = 'notes-table';
process.env.CORS_ORIGIN = 'https://notes.example';

const { main: create } = await import('../create.js');
const { main: get } = await import('../get.js');
const { main: list } = await import('../list.js');
const { main: update } = await import('../update.js');
const { main: remove } = await import('../delete.js');

const ddb = mockClient(DynamoDBDocumentClient);
const json = (response) => JSON.parse(response.body);

beforeEach(() => {
  ddb.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('create', () => {
  it('stores the note under the caller identity and returns it', async () => {
    ddb.on(PutCommand).resolves({});
    const response = await create(
      event({ body: { content: 'hello', attachment: 'a.jpg' } }),
      context,
    );

    expect(response.statusCode).toBe(200);
    const note = json(response);
    expect(note).toMatchObject({
      userId: 'us-east-1:user-1',
      content: 'hello',
      attachment: 'a.jpg',
    });
    expect(note.noteId).toMatch(/^[0-9a-f-]{36}$/);
    const [call] = ddb.commandCalls(PutCommand);
    expect(call.args[0].input).toMatchObject({
      TableName: 'notes-table',
      Item: { userId: 'us-east-1:user-1' },
    });
    expect(response.headers['Access-Control-Allow-Origin']).toBe(
      'https://notes.example',
    );
  });

  it('rejects a missing content and a malformed body without touching the table', async () => {
    expect(
      (await create(event({ body: { attachment: 'x' } }), context)).statusCode,
    ).toBe(400);
    expect(
      (await create(event({ body: 'not json' }), context)).statusCode,
    ).toBe(400);
    expect((await create(event({ body: [] }), context)).statusCode).toBe(400);
    expect(ddb.commandCalls(PutCommand)).toHaveLength(0);
  });

  it('answers 403 when the request has no identity', async () => {
    const response = await create(
      event({ body: { content: 'x' }, userId: null }),
      context,
    );
    expect(response.statusCode).toBe(403);
  });

  it('does not leak internals when DynamoDB fails', async () => {
    ddb
      .on(PutCommand)
      .rejects(new Error('secret table arn arn:aws:dynamodb:...'));
    const response = await create(event({ body: { content: 'x' } }), context);
    expect(response.statusCode).toBe(500);
    expect(json(response)).toEqual({ error: 'Internal server error.' });
    expect(console.error).toHaveBeenCalledOnce();
  });
});

describe('get', () => {
  it('returns the caller note', async () => {
    ddb.on(GetCommand).resolves({ Item: { noteId: 'n1', content: 'hi' } });
    const response = await get(event({ id: 'n1' }), context);
    expect(json(response)).toEqual({ noteId: 'n1', content: 'hi' });
    expect(ddb.commandCalls(GetCommand)[0].args[0].input.Key).toEqual({
      userId: 'us-east-1:user-1',
      noteId: 'n1',
    });
  });

  it('answers 404 when the note does not exist', async () => {
    ddb.on(GetCommand).resolves({});
    expect((await get(event({ id: 'nope' }), context)).statusCode).toBe(404);
  });
});

describe('list', () => {
  it('queries only the caller partition', async () => {
    ddb
      .on(QueryCommand)
      .resolves({ Items: [{ noteId: 'n1' }, { noteId: 'n2' }] });
    const response = await list(event(), context);
    expect(json(response)).toHaveLength(2);
    expect(
      ddb.commandCalls(QueryCommand)[0].args[0].input.ExpressionAttributeValues,
    ).toEqual({
      ':userId': 'us-east-1:user-1',
    });
  });
});

describe('update', () => {
  it('updates an existing note', async () => {
    ddb.on(UpdateCommand).resolves({});
    const response = await update(
      event({ id: 'n1', body: { content: 'new' } }),
      context,
    );
    expect(json(response)).toEqual({ status: true });
    const input = ddb.commandCalls(UpdateCommand)[0].args[0].input;
    expect(input.ConditionExpression).toBe('attribute_exists(noteId)');
    expect(input.ExpressionAttributeValues).toEqual({
      ':content': 'new',
      ':attachment': null,
    });
  });

  it('answers 404 instead of creating a note for an unknown id', async () => {
    ddb
      .on(UpdateCommand)
      .rejects(
        new ConditionalCheckFailedException({ message: 'x', $metadata: {} }),
      );
    expect(
      (await update(event({ id: 'nope', body: { content: 'x' } }), context))
        .statusCode,
    ).toBe(404);
  });

  it('rejects non-string fields', async () => {
    expect(
      (await update(event({ id: 'n1', body: { content: 5 } }), context))
        .statusCode,
    ).toBe(400);
  });
});

describe('delete', () => {
  it('deletes by the caller key', async () => {
    ddb.on(DeleteCommand).resolves({});
    const response = await remove(event({ id: 'n1' }), context);
    expect(json(response)).toEqual({ status: true });
    expect(ddb.commandCalls(DeleteCommand)[0].args[0].input.Key).toEqual({
      userId: 'us-east-1:user-1',
      noteId: 'n1',
    });
  });
});
