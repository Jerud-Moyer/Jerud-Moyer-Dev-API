import { NextFunction, Response } from "express";
import { AuthRequest } from '../types/types'

import UserService from '../services/user-service';

const breakoutToken = (bearerToken: string): string => {
  const tokenArr = bearerToken.split(' ')
  return tokenArr[0] === 'Bearer'
    ? tokenArr[1]
    : 'bad-token';
}

export default (req: AuthRequest, res: Response, next: NextFunction) => {
  let session = null
  const cookiePlease = Boolean(req.params.cookiePlease)
  if(cookiePlease) {
    session = req.cookies.session;
  } else {
    session = breakoutToken(req.headers.authorization as string)
  }
  const verification = UserService.verifyToken(session);

  // Optional app scoping: `?client=jmdev` rejects tokens issued for any other
  // app, including older tokens issued before the client claim existed.
  const expectedClient = req.query.client;
  if(expectedClient !== undefined && verification?.client !== expectedClient) {
    res.status(401).send({ message: 'Token not valid for this client' });
    return;
  }

  req.verification = verification;
  next();
};
