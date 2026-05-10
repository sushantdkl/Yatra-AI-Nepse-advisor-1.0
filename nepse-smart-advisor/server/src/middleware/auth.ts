import { Request, Response, NextFunction } from 'express';
import { IUser } from '../models/User';

export interface AuthRequest extends Request {
  user?: IUser;
}

/**
 * DEPRECATED - Authentication middleware has been removed
 * All routes are now public in demo mode
 * This middleware is kept for backward compatibility but does nothing
 */
export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  // Demo mode: skip authentication, just continue
  next();
};
