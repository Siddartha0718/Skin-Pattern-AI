import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { isCustomSessionToken } from '../lib/password.ts';
import { findUserBySessionToken, upsertGoogleUser, type SafeUserRow } from '../db/auth.ts';

export interface AuthRequest extends Request {
  authUser?: SafeUserRow;
  authToken?: string;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access this feature.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Please sign in to access this feature.' });
    return;
  }

  try {
    if (isCustomSessionToken(token)) {
      const user = await findUserBySessionToken(token);
      if (!user) {
        res.status(401).json({ error: 'Your session expired. Please sign in again.' });
        return;
      }
      req.authUser = user;
      req.authToken = token;
      next();
      return;
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email ?? '';
    const displayName =
      typeof decoded.name === 'string' && decoded.name.trim()
        ? decoded.name.trim()
        : email.split('@')[0] || 'Patient';

    req.authUser = await upsertGoogleUser(decoded.uid, email, displayName);
    req.authToken = token;
    next();
  } catch (error) {
    console.error('Error verifying auth token:', error);
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
};
