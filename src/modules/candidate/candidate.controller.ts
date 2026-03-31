import { Request, Response, NextFunction } from 'express';

export const createCandidate = async (req: Request, res: Response, next: NextFunction) => () => {
  try {
    res.send('candidate');
  } catch (error) {
    next(error);
  }
};
