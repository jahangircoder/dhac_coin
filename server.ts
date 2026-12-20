import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  AuthenticatedRequest,
  requireAuth,
  requireRole,
  signSessionToken,
} from './server/auth';
import {
  authenticateUser,
  awardCoins,
  awardCoinsToAllStudents,
  createActivity,
  createStudentAssignment,
  deleteActivity,
  getBootstrapData,
  getLocalUploadsDirectory,
  resetUserAvatar,
  toggleActivityStatus,
  toggleTransactionStatus,
  updateActivity,
  updateMentorName,
  updatePassword,
  updateSystemSettings,
  updateUserContact,
  updateUsername,
  uploadUserAvatar,
} from './server/repository';
import { isSupabaseConfigured } from './server/supabaseClient';
import type { Activity, ActivityCategory, ActivityIconType, UserRole } from './src/types';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '8mb' }));

  // Serve locally uploaded avatars safely when running without Supabase Storage
  const uploadsDir = getLocalUploadsDirectory();
  app.use(
    '/uploads/avatars',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      next();
    },
    express.static(uploadsDir, { dotfiles: 'deny', index: false })
  );

  // Health & Backend Mode Check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      backend: 'node-express',
      storageMode: isSupabaseConfigured() ? 'supabase' : 'local',
    });
  });

  // Hydrate all public app data (passwords are never returned)
  app.get('/api/bootstrap', async (_req, res) => {
    try {
      const payload = await getBootstrapData();
      res.json(payload);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load data.' });
    }
  });

  // Authenticate with username / Roll No + password
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { role, identifier, password } = req.body as {
        role?: UserRole;
        identifier?: string;
        password?: string;
      };
      if (!role || !identifier || !password) {
        res.status(400).json({ error: 'Role, username/AD No, and password are required.' });
        return;
      }
      const user = await authenticateUser(role, identifier, password);
      if (!user) {
        res.status(401).json({ error: 'Invalid credentials for the selected role.' });
        return;
      }
      const token = signSessionToken(user.userId, user.role);
      res.json({ token, user });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Login failed.' });
    }
  });

  // Upload Profile Picture (Owner or Admin) -> Synced to Supabase Storage / local uploads + DB
  app.post('/api/users/:userId/avatar', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.params;
      if (req.auth!.userId !== userId && req.auth!.role !== 'Admin') {
        res.status(403).json({ error: 'You can only update your own profile photo.' });
        return;
      }
      const { photoDataUrl } = req.body as { photoDataUrl?: string };
      if (!photoDataUrl || typeof photoDataUrl !== 'string') {
        res.status(400).json({ error: 'photoDataUrl is required.' });
        return;
      }
      const result = await uploadUserAvatar(userId, photoDataUrl);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
    }
  });

  // Reset Profile Picture to Default Avatar (Owner or Admin)
  app.delete('/api/users/:userId/avatar', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.params;
      if (req.auth!.userId !== userId && req.auth!.role !== 'Admin') {
        res.status(403).json({ error: 'You can only remove your own profile photo.' });
        return;
      }
      const result = await resetUserAvatar(userId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Reset failed.' });
    }
  });

  // Edit Username (Every User for their own account, or Admin)
  app.patch('/api/users/:userId/username', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.params;
      if (req.auth!.userId !== userId && req.auth!.role !== 'Admin') {
        res.status(403).json({ error: 'You can only edit your own username.' });
        return;
      }
      const { username } = req.body as { username?: string };
      if (!username || typeof username !== 'string') {
        res.status(400).json({ error: 'username is required.' });
        return;
      }
      const result = await updateUsername(userId, username);
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ username: result.username });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  // Edit Contact Info (Email & Phone - Owner only)
  app.patch('/api/users/:userId/contact', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.params;
      if (req.auth!.userId !== userId) {
        res.status(403).json({ error: 'You can only edit your own contact details.' });
        return;
      }
      const { email, phone } = req.body as { email?: string; phone?: string };
      if (email === undefined && phone === undefined) {
        res.status(400).json({ error: 'Email or phone number is required.' });
        return;
      }
      const result = await updateUserContact(userId, { email, phone });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ email: result.email, phone: result.phone });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Contact update failed.' });
    }
  });

  // Change Password (Owner only)
  app.patch('/api/users/:userId/password', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.params;
      if (req.auth!.userId !== userId) {
        res.status(403).json({ error: 'You can only change your own password.' });
        return;
      }
      const { currentPassword, newPassword } = req.body as {
        currentPassword?: string;
        newPassword?: string;
      };
      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Current and new passwords are required.' });
        return;
      }
      const result = await updatePassword(userId, currentPassword, newPassword);
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Password change failed.' });
    }
  });

  // Admin: Rename Class Mentor
  app.patch(
    '/api/mentors/:mentorId/name',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { fullName } = req.body as { fullName?: string };
        if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
          res.status(400).json({ error: 'fullName is required.' });
          return;
        }
        const result = await updateMentorName(req.params.mentorId, fullName);
        res.json(result);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Rename failed.' });
      }
    }
  );

  // Mentor: Award Coins (coinPoints strictly derived server-side from active activity)
  app.post(
    '/api/coin-records',
    requireAuth,
    requireRole('Mentor'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { studentAdNo, activityId, remarks } = req.body as {
          studentAdNo?: string;
          activityId?: string;
          remarks?: string;
        };
        if (!studentAdNo || !activityId) {
          res.status(400).json({ error: 'studentAdNo and activityId are required.' });
          return;
        }
        const record = await awardCoins({
          mentorUserId: req.auth!.userId,
          studentAdNo,
          activityId,
          remarks: typeof remarks === 'string' ? remarks : '',
        });
        res.status(201).json(record);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Award failed.' });
      }
    }
  );

  // Mentor: Award Coins to All Assigned Students at Once
  app.post(
    '/api/coin-records/bulk',
    requireAuth,
    requireRole('Mentor'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { activityId, remarks } = req.body as {
          activityId?: string;
          remarks?: string;
        };
        if (!activityId) {
          res.status(400).json({ error: 'activityId is required.' });
          return;
        }
        const records = await awardCoinsToAllStudents({
          mentorUserId: req.auth!.userId,
          activityId,
          remarks: typeof remarks === 'string' ? remarks : '',
        });
        res.status(201).json({ records });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Bulk award failed.' });
      }
    }
  );

  // Admin: Toggle Coin Transaction Status
  app.patch(
    '/api/coin-records/:transactionId/status',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const updated = await toggleTransactionStatus(req.params.transactionId);
        res.json(updated);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
      }
    }
  );

  // Admin: Activities CRUD
  app.post(
    '/api/activities',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { activityName, category, coinPoints, description, status, iconType } = req.body as {
          activityName?: string;
          category?: ActivityCategory;
          coinPoints?: number;
          description?: string;
          status?: 'Active' | 'Inactive';
          iconType?: ActivityIconType;
        };
        if (!activityName?.trim() || !category || !coinPoints || Number(coinPoints) <= 0) {
          res.status(400).json({ error: 'Valid activityName, category, and coinPoints are required.' });
          return;
        }
        const created = await createActivity({
          activityName: activityName.trim(),
          category,
          coinPoints: Number(coinPoints),
          description: (description || '').trim(),
          status: status === 'Inactive' ? 'Inactive' : 'Active',
          iconType: iconType || 'essay',
        });
        res.status(201).json(created);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Create failed.' });
      }
    }
  );

  app.put(
    '/api/activities/:activityId',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const body = req.body as Activity;
        if (!body.activityName?.trim() || !body.coinPoints || Number(body.coinPoints) <= 0) {
          res.status(400).json({ error: 'Valid activity details are required.' });
          return;
        }
        const updated = await updateActivity({
          ...body,
          activityId: req.params.activityId,
          coinPoints: Number(body.coinPoints),
        });
        res.json(updated);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
      }
    }
  );

  app.patch(
    '/api/activities/:activityId/toggle',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const updated = await toggleActivityStatus(req.params.activityId);
        res.json(updated);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Toggle failed.' });
      }
    }
  );

  app.delete(
    '/api/activities/:activityId',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        await deleteActivity(req.params.activityId);
        res.json({ ok: true });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Delete failed.' });
      }
    }
  );

  // Admin: Add New Student / Mentee
  app.post(
    '/api/students',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const {
          mentorId,
          studentAdNo,
          studentName,
          className,
          section,
          menteeGroup,
          profileImageUrl,
          studentStatus,
        } = req.body;
        if (!mentorId || !studentAdNo || !studentName || !className) {
          res.status(400).json({ error: 'Missing required student assignment fields.' });
          return;
        }
        const created = await createStudentAssignment({
          mentorId: String(mentorId),
          studentAdNo: String(studentAdNo),
          studentName: String(studentName),
          className: String(className),
          section: String(section || 'Main'),
          menteeGroup: menteeGroup ? String(menteeGroup) : `${className} Mentee Group`,
          profileImageUrl: String(profileImageUrl || 'avatar-omar'),
          studentStatus: studentStatus === 'Inactive' ? 'Inactive' : 'Active',
        });
        res.status(201).json(created);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Create failed.' });
      }
    }
  );

  // Admin: Update System Settings
  app.put(
    '/api/settings',
    requireAuth,
    requireRole('Admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const saved = await updateSystemSettings(req.body);
        res.json(saved);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Save failed.' });
      }
    }
  );

  // Mount Vite Dev Middleware in development, or serve built dist/ in production
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    const mode = isSupabaseConfigured() ? 'Supabase Postgres + Storage' : 'Local Node.js Fallback';
    console.log(`Sanabil Node.js server listening on http://localhost:${PORT} [${mode}]`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
