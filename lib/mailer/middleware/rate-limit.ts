import { rateLimit } from 'express-rate-limit';

// Contact form submissions per IP, including rejected ones. In-memory store,
// same single-dyno caveat as loginLimiter.
export const mailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many messages, try again later' },
});
