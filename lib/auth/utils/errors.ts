import { NextFunction, Request, Response } from 'express';

// An error that should reach the client as a 4xx with its message, rather than
// falling through to Express's default 500.
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}

export const unauthorized = (message = 'Unauthorized') => new HttpError(401, message);

// Mounted at the end of the auth router only, so other APIs in this app keep
// Express's default error handling.
export const authErrorHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
  if(err instanceof HttpError) {
    res.status(err.status).send({ message: err.message });
    return;
  }
  next(err);
};
