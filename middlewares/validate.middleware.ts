import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const validate =
  (schema: AnyZodObject) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      req.body = parsed.body ?? req.body;
      req.query = parsed.query ?? req.query;
      req.params = parsed.params ?? req.params;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.errors.map((issue) => ({
          field: issue.path.filter((p) => p !== 'body' && p !== 'query' && p !== 'params').join('.'),
          message: issue.message,
        }));
        next(
          new AppError(
            formattedErrors[0]?.message || 'Validation failed',
            400,
            'VALIDATION_ERROR',
            formattedErrors
          )
        );
        return;
      }
      next(error);
    }
  };
