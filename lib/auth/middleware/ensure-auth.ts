import { NextFunction, Response } from "express";
import { JwtPayload } from 'jsonwebtoken';
import { AuthRequest } from '../types/types'

import UserService from '../services/user-service';
import { HttpError, unauthorized } from '../utils/errors';
import { parseList } from '../utils/clients';

const breakoutToken = (bearerToken?: string): string | undefined => {
  const [scheme, token] = (bearerToken || '').split(' ');
  return scheme === 'Bearer' ? token : undefined;
}

// Throws a 401 HttpError unless `token` is valid and, when `expectedClient` is
// given, was issued for that app (older tokens without a client claim fail too).
const checkToken = (token: string | undefined, expectedClient?: unknown): JwtPayload => {
  if(!token) throw unauthorized('Missing token');

  let verification;
  try {
    verification = UserService.verifyToken(token);
  } catch {
    // Expired, malformed, or signed with the wrong secret.
    throw unauthorized('Invalid token');
  }
  if(!verification) throw unauthorized('Invalid token');

  if(expectedClient !== undefined && verification.client !== expectedClient) {
    throw unauthorized('Token not valid for this client');
  }
  return verification;
};

// GET /auth/verify: the route param picks cookie or bearer mode, and
// `?client=jmdev` optionally scopes the check to one app.
export default (req: AuthRequest, res: Response, next: NextFunction) => {
  const cookiePlease = Boolean(req.params.cookiePlease)
  const token = cookiePlease
    ? req.cookies?.session
    : breakoutToken(req.headers.authorization);

  try {
    req.verification = checkToken(token, req.query.client);
    next();
  } catch(err) {
    next(err);
  }
};

const normalizeOrigin = (origin: string) => origin.replace(/\/+$/, '');

// For an app's own protected routes: requires a token issued for `client`,
// from a bearer header if one is sent, otherwise from the session cookie.
//
// Cookie-authenticated requests must also come from an origin listed in the
// env var `originsEnv` (comma-separated, e.g. "https://amphead.com"). The
// session cookie is SameSite=None and CORS reflects any origin, so without
// this any site could make writes with a logged-in user's cookie (CSRF).
// If the env var is unset, cookie-authenticated requests are refused.
export const requireClientAuth = (client: string, originsEnv: string) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const bearer = req.headers.authorization;
      if(bearer) {
        req.verification = checkToken(breakoutToken(bearer), client);
        return next();
      }

      req.verification = checkToken(req.cookies?.session, client);

      const allowed = new Set([...parseList(process.env[originsEnv])].map(normalizeOrigin));
      const origin = req.headers.origin;
      if(!origin || !allowed.has(normalizeOrigin(origin.toLowerCase()))) {
        throw new HttpError(403, 'Origin not allowed');
      }
      next();
    } catch(err) {
      next(err);
    }
  };
