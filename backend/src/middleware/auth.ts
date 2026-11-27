import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { AppConfig } from '../config/env.js';
import { DataStore } from '../services/store.js';
import { StaffProfile, StaffRole } from '../types/domain.js';

export interface AuthenticatedRequest extends Request {
  staffUser?: StaffProfile;
}

interface DemoTokenPayload {
  sub: string;
  email: string;
  role: StaffRole;
  exp: number;
}

export function signDemoToken(user: StaffProfile, secret: string): string {
  const payload: DemoTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyDemoToken(token: string, secret: string): DemoTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as DemoTokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createAuthMiddleware(config: AppConfig, store: DataStore) {
  return async function requireAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();

    if (config.demoMode) {
      const payload = verifyDemoToken(token, config.demoJwtSecret);
      if (!payload) {
        res.status(401).json({ error: 'Invalid or expired demo session token.' });
        return;
      }
      const profile = await store.findProfileByEmail(payload.email);
      if (!profile) {
        res.status(401).json({ error: 'Authorized staff profile not found.' });
        return;
      }
      req.staffUser = profile;
      next();
      return;
    }

    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      res.status(503).json({
        error: 'Authentication is unavailable: Supabase credentials are not configured.',
      });
      return;
    }

    const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user?.email) {
      res.status(401).json({ error: 'Invalid or expired Supabase auth token.' });
      return;
    }

    const profile = await store.findProfileByEmail(data.user.email);
    if (!profile) {
      res.status(403).json({ error: 'User is not authorized for school administration.' });
      return;
    }

    req.staffUser = profile;
    next();
  };
}

export function requireRole(allowedRoles: StaffRole[]) {
  return function roleGuard(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void {
    if (!req.staffUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.staffUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}
