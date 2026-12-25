import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  authenticatePasswordUser,
  deleteSessionByToken,
  registerPasswordUser,
  updateUserContactDetails,
} from './src/db/auth.ts';
import {
  countScansForUid,
  createScanRecord,
  deleteScanForUid,
  getScanByIdForUid,
  getScansForUid,
} from './src/db/scans.ts';
import { isCustomSessionToken } from './src/lib/password.ts';
import { analyzeSkinPhoto } from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DATA_URL_LENGTH = 6_000_000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._\-\s]{3,32}$/;

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const MAX_LOGIN_FAILURES = 15;
const failedLoginMap = new Map<string, { count: number; resetAt: number }>();

function checkLoginThrottle(key: string): boolean {
  const now = Date.now();
  const entry = failedLoginMap.get(key);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < MAX_LOGIN_FAILURES;
}

function recordLoginFailure(key: string): void {
  const now = Date.now();
  const entry = failedLoginMap.get(key);
  if (!entry || now > entry.resetAt) {
    failedLoginMap.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailure(key: string): void {
  failedLoginMap.delete(key);
}

function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return null;
  }
  if (!/^[+\d\s()\-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = req.body as {
        username?: unknown;
        password?: unknown;
        phone?: unknown;
        email?: unknown;
      };

      const username = typeof body.username === 'string' ? body.username.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const rawPhone = typeof body.phone === 'string' ? body.phone : '';
      const email = typeof body.email === 'string' ? body.email.trim() : '';

      if (!USERNAME_PATTERN.test(username)) {
        res.status(400).json({
          error: 'User name must be 3 to 32 characters using letters, numbers, spaces, dots, hyphens, or underscores.',
        });
        return;
      }

      if (password.length < 8 || password.length > 128) {
        res.status(400).json({
          error: 'Password must be at least 8 characters long.',
        });
        return;
      }

      const phone = normalizePhone(rawPhone);
      if (!phone) {
        res.status(400).json({
          error: 'Please enter a valid phone number (7 to 15 digits).',
        });
        return;
      }

      if (!EMAIL_PATTERN.test(email) || email.length > 160) {
        res.status(400).json({
          error: 'Please enter a valid email address.',
        });
        return;
      }

      const result = await registerPasswordUser({
        username,
        password,
        phone,
        email,
      });

      if ('conflict' in result) {
        res.status(409).json({ error: result.conflict });
        return;
      }

      res.status(201).json({
        token: result.token,
        profile: {
          uid: result.user.uid,
          username: result.user.username,
          email: result.user.email,
          phone: result.user.phone,
          displayName: result.user.displayName,
          authProvider: result.user.authProvider,
          totalScans: 0,
        },
      });
    } catch (error: unknown) {
      console.error('Failed to register user:', error);
      const message =
        error instanceof Error ? error.message : 'Could not create your account right now.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = req.body as {
        identifier?: unknown;
        password?: unknown;
      };

      const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!identifier || !password) {
        res.status(400).json({
          error: 'Please enter your user name (or email) and password.',
        });
        return;
      }

      const throttleKey = identifier.toLowerCase();
      if (!checkLoginThrottle(throttleKey)) {
        res.status(429).json({
          error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
        });
        return;
      }

      const result = await authenticatePasswordUser({ identifier, password });
      if (!result) {
        recordLoginFailure(throttleKey);
        res.status(401).json({
          error: 'Incorrect user name/email or password.',
        });
        return;
      }

      clearLoginFailure(throttleKey);
      const totalScans = await countScansForUid(result.user.uid);

      res.json({
        token: result.token,
        profile: {
          uid: result.user.uid,
          username: result.user.username,
          email: result.user.email,
          phone: result.user.phone,
          displayName: result.user.displayName,
          authProvider: result.user.authProvider,
          totalScans,
        },
      });
    } catch (error: unknown) {
      console.error('Failed to sign in user:', error);
      const message =
        error instanceof Error ? error.message : 'Could not sign you in right now.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      if (token && isCustomSessionToken(token)) {
        await deleteSessionByToken(token);
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.authUser!;
      const totalScans = await countScansForUid(user.uid);

      res.json({
        profile: {
          uid: user.uid,
          username: user.username,
          email: user.email,
          phone: user.phone,
          displayName: user.displayName,
          authProvider: user.authProvider,
          totalScans,
        },
      });
    } catch (error: unknown) {
      console.error('Failed to load profile:', error);
      const message = error instanceof Error ? error.message : 'Could not load your account.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.authUser!;
      const body = req.body as { username?: unknown; phone?: unknown };
      const username = typeof body.username === 'string' ? body.username.trim() : '';
      const rawPhone = typeof body.phone === 'string' ? body.phone : '';

      if (!USERNAME_PATTERN.test(username)) {
        res.status(400).json({
          error: 'User name must be 3 to 32 characters using letters, numbers, spaces, dots, hyphens, or underscores.',
        });
        return;
      }

      const phone = normalizePhone(rawPhone);
      if (!phone) {
        res.status(400).json({
          error: 'Please enter a valid phone number (7 to 15 digits).',
        });
        return;
      }

      const updated = await updateUserContactDetails({
        userId: user.id,
        username,
        phone,
      });

      if ('conflict' in updated) {
        res.status(409).json({ error: updated.conflict });
        return;
      }

      const totalScans = await countScansForUid(updated.uid);
      res.json({
        profile: {
          uid: updated.uid,
          username: updated.username,
          email: updated.email,
          phone: updated.phone,
          displayName: updated.displayName,
          authProvider: updated.authProvider,
          totalScans,
        },
      });
    } catch (error: unknown) {
      console.error('Failed to update profile:', error);
      const message = error instanceof Error ? error.message : 'Could not update your details.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/scans', requireAuth, async (req: AuthRequest, res) => {
    try {
      const scans = await getScansForUid(req.authUser!.uid);
      res.json({ scans });
    } catch (error: unknown) {
      console.error('Failed to fetch scans:', error);
      const message = error instanceof Error ? error.message : 'Could not load your saved history.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/scans/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const scanId = Number.parseInt(req.params.id, 10);
      if (!Number.isInteger(scanId) || scanId <= 0) {
        res.status(400).json({ error: 'Invalid record ID.' });
        return;
      }

      const scan = await getScanByIdForUid(req.authUser!.uid, scanId);
      if (!scan) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }

      res.json({ scan });
    } catch (error: unknown) {
      console.error('Failed to fetch single scan:', error);
      const message = error instanceof Error ? error.message : 'Could not load that record.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/scans/analyze', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as {
        imageDataUrl?: unknown;
        bodyArea?: unknown;
        duration?: unknown;
        symptoms?: unknown;
        patientNote?: unknown;
      };

      const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
      if (!imageDataUrl || imageDataUrl.length > MAX_DATA_URL_LENGTH) {
        res.status(400).json({
          error: 'Please upload a valid skin photo smaller than 4 MB.',
        });
        return;
      }

      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl);
      if (!match) {
        res.status(400).json({
          error: 'Unsupported image format. Please upload a JPG, PNG, or WebP photo.',
        });
        return;
      }

      const mimeType = match[1];
      const base64Data = match[2];
      if (!ALLOWED_MIME_TYPES.has(mimeType) || base64Data.length < 100) {
        res.status(400).json({
          error: 'The uploaded photo appears incomplete or unsupported.',
        });
        return;
      }

      const bodyArea =
        typeof body.bodyArea === 'string' && body.bodyArea.trim()
          ? body.bodyArea.trim().slice(0, 80)
          : 'Not specified';
      const duration =
        typeof body.duration === 'string' && body.duration.trim()
          ? body.duration.trim().slice(0, 80)
          : 'Not sure';
      const symptoms = Array.isArray(body.symptoms)
        ? body.symptoms
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim().slice(0, 40))
            .slice(0, 10)
        : [];
      const patientNote =
        typeof body.patientNote === 'string' ? body.patientNote.trim().slice(0, 600) : '';

      const userRow = req.authUser!;

      const analysis = await analyzeSkinPhoto({
        base64Data,
        mimeType,
        bodyArea,
        duration,
        symptoms,
        patientNote,
      });

      if (!analysis.isSkinImage) {
        res.json({
          saved: false,
          isSkinImage: false,
          confidenceScore: 0,
          message:
            analysis.summary ||
            'We could not clearly see a skin area in this photo. Please try taking a closer photo in bright, natural daylight.',
        });
        return;
      }

      const savedScan = await createScanRecord({
        userId: userRow.id,
        imageDataUrl,
        mimeType,
        bodyArea,
        duration,
        symptoms,
        patientNote,
        analysis,
      });

      res.status(201).json({
        saved: true,
        isSkinImage: true,
        scan: savedScan,
      });
    } catch (error: unknown) {
      console.error('Failed to analyze skin photo:', error);
      const rawMessage = error instanceof Error ? error.message : '';
      const lower = rawMessage.toLowerCase();

      if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('not configured')) {
        res.status(503).json({
          error: 'The image analysis service is unavailable right now. Please check your API key configuration in Settings > Secrets.',
        });
        return;
      }
      if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
        res.status(429).json({
          error: 'The analysis service is temporarily busy. Please wait a moment and try again.',
        });
        return;
      }

      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Could not analyze the photo right now. Please try again.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/scans/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const scanId = Number.parseInt(req.params.id, 10);
      if (!Number.isInteger(scanId) || scanId <= 0) {
        res.status(400).json({ error: 'Invalid record ID.' });
        return;
      }

      const deleted = await deleteScanForUid(req.authUser!.uid, scanId);
      if (!deleted) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }

      res.json({ deleted: true, id: scanId });
    } catch (error: unknown) {
      console.error('Failed to delete scan:', error);
      const message = error instanceof Error ? error.message : 'Could not delete that history item.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number.parseInt(process.env.PORT ?? '3000', 10);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Skin Pattern AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
