import { rateLimit } from 'express-rate-limit';

// Failed /login attempts per IP. Successful logins (status < 400) don't count,
// so a real user who logs in normally never hits this. In-memory store: counts
// are per dyno and reset when it restarts, which is fine for a single dyno.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many login attempts, try again later' },
});
