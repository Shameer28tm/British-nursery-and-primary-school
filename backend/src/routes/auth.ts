import { Router } from 'express';
import { createClient } from '@supabase/supabase-js';
import { AppConfig } from '../config/env.js';
import {
  AuthenticatedRequest,
  createAuthMiddleware,
  signDemoToken,
} from '../middleware/auth.js';
import { createAuthRateLimiter } from '../middleware/security.js';
import { DataStore } from '../services/store.js';
import { LoginSchema } from '../validators/schemas.js';

export function createAuthRouter(config: AppConfig, store: DataStore): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(config, store);
  const authLimiter = createAuthRateLimiter();

  router.post('/login', authLimiter, async (req, res, next) => {
    try {
      const parsed = LoginSchema.parse(req.body);

      if (config.demoMode) {
        const profile = await store.findProfileByEmail(parsed.email);
        if (!profile || parsed.password !== config.demoAdminPassword) {
          res.status(401).json({ error: 'Invalid demo administrator email or password.' });
          return;
        }
        const token = signDemoToken(profile, config.demoJwtSecret);
        await store.appendAuditLog({
          actor_id: profile.id,
          actor_email: profile.email,
          actor_role: profile.role,
          action: 'demo_admin_login',
          entity_type: 'auth',
          entity_id: profile.id,
          before_state: null,
          after_state: { demo_mode: true },
          ip_address: req.ip ?? null,
        });
        res.json({
          token,
          user: profile,
          demo_mode: true,
        });
        return;
      }

      if (!config.supabaseUrl || !config.supabaseAnonKey) {
        res.status(503).json({
          error: 'Supabase authentication is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY.',
        });
        return;
      }

      const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.email,
        password: parsed.password,
      });
      if (error || !data.session || !data.user?.email) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const profile = await store.findProfileByEmail(data.user.email);
      if (!profile) {
        res.status(403).json({ error: 'Account is not authorized for school administration.' });
        return;
      }

      res.json({
        token: data.session.access_token,
        user: profile,
        demo_mode: false,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: req.staffUser,
      demo_mode: config.demoMode,
    });
  });

  router.post('/logout', (_req, res) => {
    res.json({ ok: true });
  });

  return router;
}
