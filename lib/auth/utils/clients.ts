import { NextFunction, Request, Response } from 'express';

// `client` picks the users table (`${client}_users`), and table names can't be
// passed as SQL parameters, so it must never reach a query unchecked.
//
// AUTH_CLIENTS   comma-separated apps allowed to sign up / log in, e.g. "jmdev,amphead"
// SIGNUP_CLIENTS comma-separated apps that allow public signup (default: none)

const CLIENT_NAME = /^[a-z][a-z0-9_]{0,40}$/;

export const parseList = (value?: string): Set<string> =>
  new Set(
    (value || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean)
  );

export const isValidClientName = (client: unknown): client is string =>
  typeof client === 'string' && CLIENT_NAME.test(client);

export const isKnownClient = (client: unknown): client is string =>
  isValidClientName(client) && parseList(process.env.AUTH_CLIENTS).has(client);

export const isSignupOpen = (client: string): boolean =>
  parseList(process.env.SIGNUP_CLIENTS).has(client);

// Last line of defense in the model: throws rather than building SQL from a bad name.
export const assertSafeClient = (client: unknown): string => {
  if(!isKnownClient(client)) throw new Error('Unknown client');
  return client;
};

export const requireKnownClient = (req: Request, res: Response, next: NextFunction) => {
  if(!isKnownClient(req.body?.client)) {
    res.status(400).send({ message: 'Unknown client' });
    return;
  }
  next();
};

export const requireOpenSignup = (req: Request, res: Response, next: NextFunction) => {
  if(!isSignupOpen(req.body.client)) {
    res.status(403).send({ message: 'Signup is closed' });
    return;
  }
  next();
};
