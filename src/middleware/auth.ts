import { Request, Response, NextFunction } from 'express';
import { verifySessionToken } from '../lib/authSecurity.ts';
import { getAdminAccountById } from '../db/adminAccounts.ts';
import type { AdminRole } from '../types.ts';

export interface AuthenticatedRequestUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  tokenVersion: number;
  mustChangePassword: boolean;
}

export interface AuthRequest extends Request {
  adminUser?: AuthenticatedRequestUser;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

async function resolveAuthenticatedUser(token: string): Promise<AuthenticatedRequestUser | null> {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const account = await getAdminAccountById(payload.sub);
  if (!account) return null;
  if (account.status !== 'active') return null;
  if (account.email.toLowerCase() !== payload.email.toLowerCase()) return null;
  if (account.tokenVersion !== payload.tv) return null;

  return {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role === 'owner' ? 'owner' : 'editor',
    tokenVersion: account.tokenVersion,
    mustChangePassword: Boolean(account.mustChangePassword),
  };
}

/**
 * Attaches req.adminUser when a valid Bearer token is present, otherwise continues anonymously.
 */
export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }
  try {
    const user = await resolveAuthenticatedUser(token);
    if (user) {
      req.adminUser = user;
    }
  } catch (err) {
    console.error('optionalAuth lookup error:', err);
  }
  next();
};

/**
 * Requires a valid, active, non-revoked admin Bearer token.
 */
export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  try {
    const user = await resolveAuthenticatedUser(token);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or access revoked. Please sign in again.' });
    }
    req.adminUser = user;
    next();
  } catch (err) {
    console.error('requireAuth error:', err);
    return res.status(500).json({ error: 'Unable to verify authentication right now.' });
  }
};

/**
 * Requires an authenticated admin with one of the specified roles.
 */
export const requireRole = (...allowedRoles: AdminRole[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    try {
      const user = await resolveAuthenticatedUser(token);
      if (!user) {
        return res.status(401).json({ error: 'Session expired or access revoked. Please sign in again.' });
      }
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ error: 'Insufficient permissions for this action.' });
      }
      req.adminUser = user;
      next();
    } catch (err) {
      console.error('requireRole error:', err);
      return res.status(500).json({ error: 'Unable to verify permissions right now.' });
    }
  };
};
