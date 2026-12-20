import { NextFunction, Response } from "express";
import { AuthRequest } from '../types/types'

import UserService from '../services/user-service';
import { unauthorized } from '../utils/errors';

const breakoutToken = (bearerToken?: string): string | undefined => {
  const [scheme, token] = (bearerToken || '').split(' ');
  return scheme === 'Bearer' ? token : undefined;
}

export default (req: AuthRequest, res: Response, next: NextFunction) => {
  const cookiePlease = Boolean(req.params.cookiePlease)
  const session: string | undefined = cookiePlease
    ? req.cookies?.session
    : breakoutToken(req.headers.authorization);

  if(!session) return next(unauthorized('Missing token'));

  let verification;
  try {
    verification = UserService.verifyToken(session);
  } catch {
    // Expired, malformed, or signed with the wrong secret.
    return next(unauthorized('Invalid token'));
  }
  if(!verification) return next(unauthorized('Invalid token'));

  // Optional app scoping: `?client=jmdev` rejects tokens issued for any other
  // app, including older tokens issued before the client claim existed.
  const expectedClient = req.query.client;
  if(expectedClient !== undefined && verification.client !== expectedClient) {
    return next(unauthorized('Token not valid for this client'));
  }

  req.verification = verification;
  next();
};
