import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { getUserId, parseBody } from '../libs/handler-lib.js';
import { badRequest } from '../libs/errors.js';
import { context, event } from './helpers.js';

afterEach(() => vi.restoreAllMocks());

describe('handler wrapper', () => {
  it('wraps the result in a 200 response with the configured CORS origin', async () => {
    process.env.CORS_ORIGIN = 'https://notes.example';
    const response = await handler(async () => ({ ok: true }))(
      event(),
      context,
    );
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({ ok: true });
    expect(response.headers['Access-Control-Allow-Origin']).toBe(
      'https://notes.example',
    );
  });

  it('keeps the status and message of an HttpError', async () => {
    const response = await handler(async () => {
      throw badRequest('nope');
    })(event(), context);
    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({ error: 'nope' });
  });

  it('logs unknown errors as JSON and answers a generic 500', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await handler(async () => {
      throw new Error('db password is hunter2');
    })(event(), context);
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('hunter2');
    const logged = JSON.parse(error.mock.calls[0][0]);
    expect(logged).toMatchObject({
      level: 'error',
      requestId: 'req-1',
      errorMessage: 'db password is hunter2',
    });
  });
});

describe('request helpers', () => {
  it('reads the identity or answers 403', () => {
    expect(getUserId(event())).toBe('us-east-1:user-1');
    expect(() => getUserId(event({ userId: null }))).toThrow(/Forbidden/);
  });

  it('parses only JSON objects', () => {
    expect(parseBody(event({ body: { a: 1 } }))).toEqual({ a: 1 });
    for (const body of ['', 'null', '[1]', '{oops']) {
      expect(() => parseBody({ body })).toThrow(/JSON object/);
    }
  });
});
