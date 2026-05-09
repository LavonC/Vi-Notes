import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend the Express Request to include our custom user object
export interface AuthRequest extends Request {
  user?: {
    id: string;
  };
}

const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const token = req.header('Authorization');

  if (!token) {
    res.status(401).json({ message: 'No authentication token, authorization denied.' });
    return;
  }

  try {
    const decoded = jwt.verify(token.replace('Bearer ', ''), process.env.JWT_SECRET || 'fallback_secret') as jwt.JwtPayload;
    if (decoded && decoded.user) {
      req.user = decoded.user;
    }
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is invalid or expired.' });
  }
};

export default authMiddleware;