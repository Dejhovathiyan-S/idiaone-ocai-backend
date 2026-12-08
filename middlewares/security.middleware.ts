import { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { sanitizeNoSqlPayload } from '../utils/sanitize';

/**
 * Sanitizes req.body, req.query, and req.params against NoSQL operator injection,
 * prototype pollution, and inline script tags.
 */
export const sanitizeInputs = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeNoSqlPayload(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeNoSqlPayload(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeNoSqlPayload(req.params);
  }
  next();
};

/**
 * Strict brute-force rate limiter for authentication routes (/api/auth/login & /register).
 */
export const authRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.authRateLimitMax,
  skip: () => env.nodeEnv === 'test',
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
});
