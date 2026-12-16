import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from './db/store.js';
import { createToken, authMiddleware } from './utils/auth.js';
import { hashSecret, verifySecret } from './utils/crypto.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const CLIENT_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const store = await createStore();

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, mode: store.mode, timestamp: new Date().toISOString() });
});

app.post('/api/auth/login', async (req, res) => {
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

app.post('/api/auth/setup', async (req, res) => {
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

app.get('/api/profile', authMiddleware, protectedRoute(async (_req, res) => {
  res.json(await store.getProfile());
}));

app.post('/api/vault-lock/setup', authMiddleware, protectedRoute(async (req, res) => {
  const { pin } = req.body || {};
  if (!pin || String(pin).length < 4) {
    return res.status(400).json({ error: 'PIN must be at least 4 characters.' });
  }
  res.json(await store.setupVaultPin(String(pin)));
}));

app.post('/api/vault-lock/verify', authMiddleware, protectedRoute(async (req, res) => {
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

app.post('/api/ai/ask', authMiddleware, protectedRoute(async (req, res) => {
  const question = String(req.body?.question || '').trim();
  if (!question) return res.status(400).json({ error: 'Question is required.' });

  const qLower = question.toLowerCase();
  const stopWords = new Set(['what', 'which', 'show', 'me', 'my', 'all', 'the', 'about', 'for', 'have', 'i', 'were', 'did', 'in', 'on', 'a', 'an', 'to', 'of', 'is', 'are']);
  const keywords = qLower.split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !stopWords.has(w));

  const allEntries = await store.listEntries();
  const tasks = await store.listTasks();

  const scored = allEntries
    .map((e) => {
      const hay = `${e.module} ${e.subtype} ${e.title} ${e.body} ${(e.tags || []).join(' ')} ${e.mood || ''}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (hay.includes(kw)) score += 2;
        if (e.module.includes(kw) || e.subtype.includes(kw)) score += 3;
      }
      if (qLower.includes('shayari') && e.subtype === 'shayari') score += 5;
      if (qLower.includes('movie') && e.subtype === 'movie') score += 5;
      if (qLower.includes('song') && e.subtype === 'song') score += 5;
      if (qLower.includes('goal') && e.module === 'goals') score += 5;
      if (qLower.includes('idea') && (e.subtype === 'idea' || e.module === 'vault')) score += 4;
      return { entry: e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const matchedTasks = tasks.filter((t) =>
    keywords.some((kw) => `${t.title} ${t.notes}`.toLowerCase().includes(kw)) ||
    (qLower.includes('achieve') && t.completed) ||
    qLower.includes('task')
  );

  let answer = '';
  if (scored.length === 0 && matchedTasks.length === 0) {
    answer = `I searched your Alkaar universe for "${question}", but didn't find matching public entries yet. Try adding more notes, shayaris, goals, or movies—or ask about your goals, shayaris, movies, or ideas.`;
  } else {
    const parts = [];
    if (scored.length > 0) {
      parts.push(`Here is what I found in your personal archive (${scored.length} matching ${scored.length === 1 ? 'entry' : 'entries'}):`);
      for (const { entry } of scored) {
        const preview = entry.locked ? '[Locked private entry]' : entry.body.slice(0, 140).replace(/\n/g, ' ');
        parts.push(`• [${entry.module} · ${entry.subtype}] ${entry.title}${preview ? ` — "${preview}${entry.body.length > 140 ? '…' : ''}"` : ''}`);
      }
    }
    if (matchedTasks.length > 0) {
      parts.push(`\nRelated tasks (${matchedTasks.length}):`);
      for (const t of matchedTasks.slice(0, 4)) {
        parts.push(`• ${t.completed ? '✓' : '○'} ${t.title}`);
      }
    }
    answer = parts.join('\n');
  }

  res.json({
    question,
    answer,
    sources: scored.map((s) => s.entry),
    tasks: matchedTasks.slice(0, 4),
  });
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
  console.log(`[alkaar] API server running on http://localhost:${PORT} (mode: ${store.mode})`);
});