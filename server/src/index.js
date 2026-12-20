import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from './db/store.js';
import { createToken, authMiddleware } from './utils/auth.js';
import { hashSecret, verifySecret } from './utils/crypto.js';
import { createPasscodeChangeHash, PasscodeChangeError } from './utils/passcode.js';
import { askDivshi } from './utils/divshi.js';
import { runDivshiCommand } from './utils/divshiCommands.js';
import { getAiConfig } from './utils/aiConfig.js';
import { ensureUploadsDir, resolveUploadPath, saveBase64Image } from './utils/uploads.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const CLIENT_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

ensureUploadsDir();

const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins
      ? { origin: allowedOrigins, credentials: true }
      : undefined
  )
);
app.use(express.json({ limit: '12mb' }));

const rateBuckets = new Map();
function createRateLimit({ windowMs = 15 * 60 * 1000, max = 30 } = {}) {
  return (req, res, next) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > max) {
      return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    }
    return next();
  };
}
const authRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

const store = await createStore();

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, mode: store.mode, timestamp: new Date().toISOString() });
});

app.post('/api/auth/login', authRateLimit, async (req, res) => {
  const { passcode } = req.body || {};
  if (!passcode) return res.status(400).json({ error: 'Passcode is required.' });
  const profile = await store.getProfile();
  const passcodeHash = profile.passcodeHash;
  if (!passcodeHash) {
    return res.status(400).json({ error: 'No passcode set. Configure on first run.' });
  }
  const valid = verifySecret(String(passcode), passcodeHash);
  if (!valid) return res.status(401).json({ error: 'Invalid passcode.' });
  const token = createToken({ userId: 'alkaar-user', name: profile.name });
  res.json({ token, user: { name: profile.name, spaceName: profile.spaceName } });
});

app.post('/api/auth/setup', authRateLimit, async (req, res) => {
  const { passcode, name, spaceName, tagline } = req.body || {};
  if (!passcode || String(passcode).length < 4) {
    return res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
  }
  const profile = await store.getProfile();
  if (profile.passcodeHash) {
    return res.status(400).json({ error: 'Passcode already configured.' });
  }
  const passcodeHash = hashSecret(passcode);
  await store.updateProfile({ passcodeHash, name, spaceName, tagline });
  const token = createToken({ userId: 'alkaar-user', name: name || 'Alok' });
  res.json({ token, user: { name: name || 'Alok', spaceName: spaceName || 'Alkaar' } });
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const profile = await store.getProfile();
  res.json({ user: { name: profile.name, spaceName: profile.spaceName, tagline: profile.tagline } });
});

function protectedRoute(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
}

app.post('/api/auth/change-passcode', authMiddleware, authRateLimit, protectedRoute(async (req, res) => {
  const { currentPasscode, newPasscode } = req.body || {};
  const profile = await store.getProfile();
  let passcodeHash;
  try {
    passcodeHash = createPasscodeChangeHash(currentPasscode, newPasscode, profile.passcodeHash);
  } catch (err) {
    if (err instanceof PasscodeChangeError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    throw err;
  }
  await store.updateProfile({ passcodeHash });
  res.json({ ok: true });
}));

app.get('/api/profile', authMiddleware, protectedRoute(async (_req, res) => {
  const safeProfile = await store.getProfile();
  delete safeProfile.passcodeHash;
  res.json(safeProfile);
}));

app.post('/api/vault-lock/setup', authMiddleware, protectedRoute(async (req, res) => {
  const { pin } = req.body || {};
  if (!pin || String(pin).length < 4) {
    return res.status(400).json({ error: 'PIN must be at least 4 characters.' });
  }
  res.json(await store.setupVaultPin(String(pin)));
}));

app.post('/api/vault-lock/verify', authMiddleware, authRateLimit, protectedRoute(async (req, res) => {
  const { pin } = req.body || {};
  const valid = await store.verifyVaultPin(String(pin || ''));
  res.json({ valid });
}));

app.get('/api/dashboard', authMiddleware, protectedRoute(async (_req, res) => {
  const [tasks, habits, goals, onThisDay, recentWords, recentJournal] = await Promise.all([
    store.listTasks(),
    store.listHabits(),
    store.listEntries({ module: 'goals' }),
    store.getOnThisDay(),
    store.listEntries({ module: 'words' }),
    store.listEntries({ module: 'journal' }),
  ]);

  res.json({
    today: new Date().toISOString(),
    tasks,
    habits,
    goals: goals.slice(0, 4),
    onThisDay,
    recentWords: recentWords.slice(0, 3),
    recentJournal: recentJournal.slice(0, 3),
  });
}));

app.get('/api/entries', authMiddleware, protectedRoute(async (req, res) => {
  const { module, subtype, tag } = req.query;
  res.json(await store.listEntries({ module, subtype, tag }));
}));

app.post('/api/entries', authMiddleware, protectedRoute(async (req, res) => {
  try {
    const { vaultPin, ...payload } = req.body || {};
    if (payload.is_private) {
      const ok = await store.verifyVaultPin(String(vaultPin || ''));
      if (!ok) return res.status(403).json({ error: 'Invalid Vault PIN.' });
    }
    const created = await store.createEntry(payload, vaultPin ? String(vaultPin) : undefined);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}));

app.patch('/api/entries/:id', authMiddleware, protectedRoute(async (req, res) => {
  const updated = await store.updateEntry(req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Entry not found' });
  res.json(updated);
}));

app.post('/api/entries/:id/unlock', authMiddleware, protectedRoute(async (req, res) => {
  try {
    const { pin } = req.body || {};
    const valid = await store.verifyVaultPin(String(pin || ''));
    if (!valid) return res.status(403).json({ error: 'Invalid Vault PIN.' });
    const unlocked = await store.unlockEntry(req.params.id, String(pin));
    if (!unlocked) return res.status(404).json({ error: 'Entry not found' });
    res.json(unlocked);
  } catch {
    res.status(403).json({ error: 'Could not decrypt entry with that PIN.' });
  }
}));

app.delete('/api/entries/:id', authMiddleware, protectedRoute(async (req, res) => {
  const ok = await store.deleteEntry(req.params.id);
  res.json({ deleted: ok });
}));

app.get('/api/tasks', authMiddleware, protectedRoute(async (_req, res) => {
  res.json(await store.listTasks());
}));

app.post('/api/tasks', authMiddleware, protectedRoute(async (req, res) => {
  if (!req.body?.title) return res.status(400).json({ error: 'Task title is required.' });
  res.status(201).json(await store.createTask(req.body));
}));

app.patch('/api/tasks/:id', authMiddleware, protectedRoute(async (req, res) => {
  const updated = await store.updateTask(req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Task not found' });
  res.json(updated);
}));

app.delete('/api/tasks/:id', authMiddleware, protectedRoute(async (req, res) => {
  res.json({ deleted: await store.deleteTask(req.params.id) });
}));

app.get('/api/habits', authMiddleware, protectedRoute(async (_req, res) => {
  res.json(await store.listHabits());
}));

app.post('/api/habits', authMiddleware, protectedRoute(async (req, res) => {
  if (!req.body?.title) return res.status(400).json({ error: 'Habit title is required.' });
  res.status(201).json(await store.createHabit(req.body));
}));

app.post('/api/habits/:id/toggle', authMiddleware, protectedRoute(async (req, res) => {
  const updated = await store.toggleHabit(req.params.id, req.body?.date);
  if (!updated) return res.status(404).json({ error: 'Habit not found' });
  res.json(updated);
}));

app.delete('/api/habits/:id', authMiddleware, protectedRoute(async (req, res) => {
  res.json({ deleted: await store.deleteHabit(req.params.id) });
}));

app.get('/api/search', authMiddleware, protectedRoute(async (req, res) => {
  res.json(await store.globalSearch(req.query.q));
}));

app.get('/api/timeline', authMiddleware, protectedRoute(async (_req, res) => {
  res.json(await store.getTimeline());
}));

app.get('/api/on-this-day', authMiddleware, protectedRoute(async (_req, res) => {
  res.json(await store.getOnThisDay());
}));

app.post('/api/uploads', authMiddleware, protectedRoute(async (req, res) => {
  try {
    const saved = saveBase64Image(req.body || {});
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}));

app.get('/api/uploads/:filename', (req, res) => {
  const filePath = resolveUploadPath(req.params.filename);
  if (!filePath) return res.status(404).json({ error: 'Image not found.' });
  res.sendFile(filePath);
});

app.post('/api/ai/command', authMiddleware, protectedRoute(async (req, res) => {
  const command = String(req.body?.command || req.body?.question || '').trim();
  if (!command) return res.status(400).json({ error: 'Command is required.' });

  const reply = await runDivshiCommand({ command, store });
  res.json(reply);
}));

app.post('/api/ai/ask', authMiddleware, protectedRoute(async (req, res) => {
  const question = String(req.body?.question || '').trim();
  if (!question) return res.status(400).json({ error: 'Question is required.' });

  const [entries, tasks, habits, profile] = await Promise.all([
    store.listEntries(),
    store.listTasks(),
    store.listHabits(),
    store.getProfile(),
  ]);

  const reply = await askDivshi({
    question,
    entries,
    tasks,
    habits,
    userName: profile?.name,
  });

  res.json(reply);
}));

app.get('/api/export', authMiddleware, protectedRoute(async (_req, res) => {
  const payload = await store.exportAll();
  res.setHeader('Content-Disposition', 'attachment; filename="alkaar-backup.json"');
  res.json(payload);
}));

if (existsSync(path.join(CLIENT_DIST, 'index.html'))) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(CLIENT_DIST, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
}

app.listen(PORT, '0.0.0.0', () => {
  const ai = getAiConfig();
  console.log(`[alkaar] API server running on http://localhost:${PORT} (mode: ${store.mode}, divshi: ${ai ? `${ai.provider}/${ai.model}` : 'archive-search'})`);
});