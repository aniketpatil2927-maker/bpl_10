import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AdminRole } from '../models/types';

export interface AuthPayload {
  id: number;
  email: string;
  name: string;
  role: AdminRole;
  teamId?: number | null;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthPayload;
    }
  }
}

export function authenticateAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;

  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (queryToken) {
    token = queryToken.trim();
  }

  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    if (!decoded || !decoded.id || !['admin', 'super_admin', 'team_owner'].includes(decoded.role)) {
      res.status(403).json({ success: false, message: 'Insufficient permissions.' });
      return;
    }
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

export function requireRole(...roles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      res.status(403).json({ success: false, message: 'Access denied.' });
      return;
    }
    next();
  };
}
