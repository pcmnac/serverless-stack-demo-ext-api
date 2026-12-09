/** An error that is safe to show to the caller: its message goes into the response body. */
export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

export const badRequest = (message) => new HttpError(400, message);
export const notFound = (message = 'Item not found.') =>
  new HttpError(404, message);
