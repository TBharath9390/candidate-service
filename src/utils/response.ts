import { Response } from 'express';

export const sendSuccess = (res: Response, data: unknown, status = 200, meta?: unknown) => {
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
};

export const sendError = (res: Response, message: string, status = 400, errors?: unknown) => {
  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};