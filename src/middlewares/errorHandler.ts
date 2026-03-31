import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { sendError } from '../utils/response';

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return sendError(res, 'Validation failed', 422, err.flatten().fieldErrors);
  }
  if (err instanceof Error) {
    return sendError(res, err.message, 500);
  }
  return sendError(res, 'Internal server error', 500);
};