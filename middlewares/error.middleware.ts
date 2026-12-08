import { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { sendError } from '../utils/apiResponse';

export const notFoundHandler = (req: Request, res: Response): Response => {
  return sendError(
    res,
    404,
    `Route not found: ${req.method} ${req.originalUrl}`,
    'NOT_FOUND'
  );
};

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.code, err.details);
  }

  if (err instanceof TokenExpiredError) {
    return sendError(res, 401, 'Session expired. Please log in again.', 'TOKEN_EXPIRED');
  }

  if (err instanceof JsonWebTokenError) {
    return sendError(res, 401, 'Invalid authentication token.', 'INVALID_TOKEN');
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(
      res,
      400,
      errors[0]?.message || 'Database validation error',
      'VALIDATION_ERROR',
      errors
    );
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(
      res,
      400,
      `Invalid identifier format for field '${err.path}'.`,
      'INVALID_ID'
    );
  }

  // Handle MongoDB duplicate key errors (code 11000)
  const mongoErr = err as Error & { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoErr.code === 11000) {
    const keys = Object.keys(mongoErr.keyPattern || {});
    let message = 'A record with this value already exists.';
    if (keys.includes('submittedBy') && keys.includes('awardCategory')) {
      message = 'You have already submitted a nomination in this award category.';
    } else if (keys.includes('awardCategory') && keys.includes('email')) {
      message = 'A nominee with this email address has already been nominated in this category.';
    } else if (keys.includes('awardCategory') && keys.includes('nomineeNameNormalized')) {
      message = 'This nominee has already been nominated in the selected award category.';
    } else if (keys.includes('email')) {
      message = 'An account with this email address already exists.';
    } else if (keys.includes('title') || keys.includes('slug')) {
      message = 'An award category with this title already exists.';
    }
    return sendError(res, 409, message, 'DUPLICATE_ENTRY', { fields: keys });
  }

  if (env.nodeEnv !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return sendError(
    res,
    500,
    env.nodeEnv === 'production'
      ? 'An unexpected internal error occurred.'
      : err.message || 'Internal server error',
    'INTERNAL_SERVER_ERROR'
  );
};
