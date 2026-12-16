import pg from 'pg';
import crypto from 'node:crypto';
import { encryptText, decryptText, hashSecret, verifySecret } from '../utils/crypto.js';
import { createInitialSeed } from './seed.js';

const { Pool } = pg;

const MONTHS = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
  april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8,
  october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11,
};

function parseMonthYearQuery(q) {
  const tokens = q.toLowerCase().trim().split(/\s+/);
  let month = null;
  let year = null;
  for (const t of tokens) {
    if (MONTHS[t] !== undefined) month = MONTHS[t];
    else if (/^(19|20)\d{2}$/.test(t)) year = Number(t);
  }
  return month !== null || year !== null ? { month, year } : null;
}

function sanitizeEntry(entry) {
  if (!entry.is_private) return entry;
  return { ...entry, body: '', locked: true };
}

function computeStreak(habitId, logs) {
  const doneDates = new Set(
    logs.filter((l) => l.habit_id === habitId && l.completed).map((l) => l.log_date)
  );
  let streak = 0;
  const cursor = new Date();
  const todayStr = cursor.toISOString().slice(0, 10);
  if (!doneDates.has(todayStr)) cursor.setDate(cursor.getDate() - 1);
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!doneDates.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

class PostgresStore {
  constructor(pool) {
    this.mode = 'postgresql';
    this.pool = pool;
  }

  async initialize() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL DEFAULT 'Alok',
        space_name TEXT NOT NULL DEFAULT 'Alkaar',
        tagline TEXT NOT NULL DEFAULT 'Your private digital universe.',
        passcode_hash TEXT,
        vault_pin_hash TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS space_name TEXT NOT NULL DEFAULT 'Alkaar',
        ADD COLUMN IF NOT EXISTS tagline TEXT NOT NULL DEFAULT 'Your private digital universe.';
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        module TEXT NOT NULL CHECK (module IN (
          'journal', 'words', 'goals', 'entertainment', 'vault', 'memories', 'reflection'
        )),
        subtype TEXT NOT NULL DEFAULT 'note',
        title TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        mood TEXT,
        tags TEXT[] NOT NULL DEFAULT '{}',
        is_private BOOLEAN NOT NULL DEFAULT FALSE,
        encrypted_payload JSONB,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        due_date DATE,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        completed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS habits (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        routine TEXT NOT NULL DEFAULT 'anytime' CHECK (routine IN ('morning', 'night', 'anytime')),
        target_days_per_week INT NOT NULL DEFAULT 7,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS habit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
        log_date DATE NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT TRUE,
        UNIQUE(habit_id, log_date)
      );
    `);

    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS idx_entries_module ON entries(module);
      CREATE INDEX IF NOT EXISTS idx_entries_occurred_at ON entries(occurred_at DESC);
      CREATE INDEX IF NOT EXISTS idx_entries_tags ON entries USING GIN(tags);
    `);

    const userRes = await this.pool.query('SELECT * FROM users LIMIT 1');
    if (userRes.rows.length === 0) {
      const seed = createInitialSeed();
      await this.seedDatabase(seed);
    }
  }

  async seedDatabase(seed) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO users (name, space_name, tagline, vault_pin_hash) VALUES ($1, $2, $3, $4)`,
        [seed.profile.name, seed.profile.spaceName, seed.profile.tagline, seed.profile.vaultPinHash]
      );

      for (const task of seed.tasks) {
        await client.query(
          `INSERT INTO tasks (id, title, notes, due_date, priority, completed, completed_at, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [task.id, task.title, task.notes, task.due_date, task.priority, task.completed, task.completed_at, task.created_at]
        );
      }

      for (const habit of seed.habits) {
        await client.query(
          `INSERT INTO habits (id, title, routine, target_days_per_week, created_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [habit.id, habit.title, habit.routine, habit.target_days_per_week, new Date().toISOString()]
        );
      }

      for (const log of seed.habit_logs) {
        await client.query(
          `INSERT INTO habit_logs (habit_id, log_date, completed) VALUES ($1, $2, $3)
           ON CONFLICT (habit_id, log_date) DO NOTHING`,
          [log.habit_id, log.log_date, log.completed]
        );
      }

      for (const entry of seed.entries) {
        await client.query(
          `INSERT INTO entries (id, module, subtype, title, body, mood, tags, is_private, encrypted_payload, metadata, occurred_at, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [entry.id, entry.module, entry.subtype, entry.title, entry.body, entry.mood, entry.tags, entry.is_private, entry.encrypted_payload, JSON.stringify(entry.metadata), entry.occurred_at, entry.created_at, entry.updated_at]
        );
      }

      await client.query('COMMIT');
      console.log('[alkaar] PostgreSQL seeded with initial data');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getProfile() {
    const res = await this.pool.query('SELECT name, space_name as "spaceName", tagline, vault_pin_hash as "vaultPinHash", passcode_hash as "passcodeHash" FROM users LIMIT 1');
    const row = res.rows[0];
    return { name: row.name, spaceName: row.spaceName, tagline: row.tagline, hasVaultPin: Boolean(row.vaultPinHash), passcodeHash: row.passcodeHash };
  }

  async updateProfile(patch) {
    const sets = [];
    const vals = [];
    let idx = 1;
    if (patch.name !== undefined) { sets.push(`name = $${idx++}`); vals.push(patch.name); }
    if (patch.spaceName !== undefined) { sets.push(`space_name = $${idx++}`); vals.push(patch.spaceName); }
    if (patch.tagline !== undefined) { sets.push(`tagline = $${idx++}`); vals.push(patch.tagline); }
    if (patch.vaultPinHash !== undefined) { sets.push(`vault_pin_hash = $${idx++}`); vals.push(patch.vaultPinHash); }
    if (patch.passcodeHash !== undefined) { sets.push(`passcode_hash = $${idx++}`); vals.push(patch.passcodeHash); }
    if (sets.length === 0) return this.getProfile();
    await this.pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = (SELECT id FROM users LIMIT 1)`, vals);
    return this.getProfile();
  }

  async setupVaultPin(pin) {
    await this.pool.query('UPDATE users SET vault_pin_hash = $1 WHERE id = (SELECT id FROM users LIMIT 1)', [hashSecret(pin)]);
    return { hasVaultPin: true };
  }

  async verifyVaultPin(pin) {
    const res = await this.pool.query('SELECT vault_pin_hash FROM users LIMIT 1');
    const hash = res.rows[0]?.vault_pin_hash;
    if (!hash) return true;
    return verifySecret(pin, hash);
  }

  async listEntries({ module, subtype, tag } = {}) {
    let query = 'SELECT * FROM entries';
    const conditions = [];
    const vals = [];
    let idx = 1;
    if (module) { conditions.push(`module = $${idx++}`); vals.push(module); }
    if (subtype) { conditions.push(`subtype = $${idx++}`); vals.push(subtype); }
    if (tag) { conditions.push(`$${idx++} = ANY(tags)`); vals.push(tag); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY occurred_at DESC';
    const res = await this.pool.query(query, vals);
    return res.rows.map(sanitizeEntry);
  }

  async createEntry(payload, vaultPin) {
    const now = new Date().toISOString();
    const isPrivate = Boolean(payload.is_private);
    let body = payload.body || '';
    let encrypted_payload = null;

    if (isPrivate) {
      if (!vaultPin) throw new Error('Vault PIN is required to lock a private entry.');
      encrypted_payload = encryptText(body, vaultPin);
      body = '';
    }

    const id = crypto.randomUUID();
    await this.pool.query(
      `INSERT INTO entries (id, module, subtype, title, body, mood, tags, is_private, encrypted_payload, metadata, occurred_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [id, payload.module || 'journal', payload.subtype || 'note', payload.title || 'Untitled', body, payload.mood || null, payload.tags || [], isPrivate, encrypted_payload, JSON.stringify(payload.metadata || {}), payload.occurred_at || now, now, now]
    );

    const res = await this.pool.query('SELECT * FROM entries WHERE id = $1', [id]);
    return sanitizeEntry(res.rows[0]);
  }

  async updateEntry(id, patch) {
    const currentRes = await this.pool.query('SELECT * FROM entries WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) return null;
    const current = currentRes.rows[0];

    const sets = [];
    const vals = [];
    let idx = 1;

    const allowed = ['module', 'subtype', 'title', 'body', 'mood', 'tags', 'is_private', 'occurred_at', 'metadata'];
    for (const key of allowed) {
      if (patch[key] !== undefined) {
        sets.push(`${key} = $${idx++}`);
        vals.push(key === 'metadata' ? JSON.stringify({ ...current.metadata, ...patch.metadata }) : patch[key]);
      }
    }
    sets.push(`updated_at = $${idx++}`);
    vals.push(new Date().toISOString());
    vals.push(id);

    await this.pool.query(`UPDATE entries SET ${sets.join(', ')} WHERE id = $${idx}`, vals);
    const res = await this.pool.query('SELECT * FROM entries WHERE id = $1', [id]);
    return sanitizeEntry(res.rows[0]);
  }

  async unlockEntry(id, pin) {
    const res = await this.pool.query('SELECT * FROM entries WHERE id = $1', [id]);
    const entry = res.rows[0];
    if (!entry) return null;
    if (!entry.is_private || !entry.encrypted_payload) return entry;
    const body = decryptText(entry.encrypted_payload, pin);
    return { ...entry, body, locked: false };
  }

  async deleteEntry(id) {
    const res = await this.pool.query('DELETE FROM entries WHERE id = $1', [id]);
    return res.rowCount > 0;
  }

  async listTasks() {
    const res = await this.pool.query('SELECT * FROM tasks ORDER BY completed ASC, created_at DESC');
    return res.rows;
  }

  async createTask(payload) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.pool.query(
      `INSERT INTO tasks (id, title, notes, due_date, priority, completed, completed_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, payload.title, payload.notes || '', payload.due_date || new Date().toISOString().slice(0, 10), payload.priority || 'medium', false, null, now]
    );
    const res = await this.pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    return res.rows[0];
  }

  async updateTask(id, patch) {
    const currentRes = await this.pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) return null;
    const current = currentRes.rows[0];

    const sets = [];
    const vals = [];
    let idx = 1;
    const allowed = ['title', 'notes', 'due_date', 'priority', 'completed'];
    for (const key of allowed) {
      if (patch[key] !== undefined) {
        sets.push(`${key} = $${idx++}`);
        vals.push(patch[key]);
      }
    }
    if (patch.completed !== undefined) {
      sets.push(`completed_at = $${idx++}`);
      vals.push(patch.completed ? (current.completed_at || new Date().toISOString()) : null);
    }
    if (sets.length === 0) return current;
    vals.push(id);
    await this.pool.query(`UPDATE tasks SET ${sets.join(', ')} WHERE id = $${idx}`, vals);
    const res = await this.pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    return res.rows[0];
  }

  async deleteTask(id) {
    const res = await this.pool.query('DELETE FROM tasks WHERE id = $1', [id]);
    return res.rowCount > 0;
  }

  async listHabits() {
    const today = new Date().toISOString().slice(0, 10);
    const habitsRes = await this.pool.query('SELECT * FROM habits ORDER BY created_at ASC');
    const logsRes = await this.pool.query('SELECT * FROM habit_logs');
    const logs = logsRes.rows;

    return habitsRes.rows.map((h) => {
      const completedToday = logs.some((l) => l.habit_id === h.id && l.log_date === today && l.completed);
      const recentDates = logs.filter((l) => l.habit_id === h.id && l.completed).map((l) => l.log_date);
      return { ...h, completedToday, streak: computeStreak(h.id, logs), completedDates: recentDates };
    });
  }

  async createHabit(payload) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.pool.query(
      `INSERT INTO habits (id, title, routine, target_days_per_week, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, payload.title, payload.routine || 'anytime', Number(payload.target_days_per_week) || 7, now]
    );
    const habit = { id, title: payload.title, routine: payload.routine || 'anytime', target_days_per_week: Number(payload.target_days_per_week) || 7, created_at: now };
    return { ...habit, completedToday: false, streak: 0, completedDates: [] };
  }

  async toggleHabit(id, dateStr) {
    const targetDate = dateStr || new Date().toISOString().slice(0, 10);
    const existing = await this.pool.query('SELECT * FROM habit_logs WHERE habit_id = $1 AND log_date = $2', [id, targetDate]);
    if (existing.rows.length > 0) {
      await this.pool.query('DELETE FROM habit_logs WHERE habit_id = $1 AND log_date = $2', [id, targetDate]);
    } else {
      await this.pool.query('INSERT INTO habit_logs (habit_id, log_date, completed) VALUES ($1, $2, $3)', [id, targetDate, true]);
    }
    const all = await this.listHabits();
    return all.find((h) => h.id === id) || null;
  }

  async deleteHabit(id) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM habit_logs WHERE habit_id = $1', [id]);
      const res = await client.query('DELETE FROM habits WHERE id = $1', [id]);
      await client.query('COMMIT');
      return res.rowCount > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async globalSearch(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return { entries: [], tasks: [], habits: [] };
    const dateFilter = parseMonthYearQuery(q);

    let entriesQuery = 'SELECT * FROM entries';
    const conditions = [];
    const vals = [];
    let idx = 1;

    if (dateFilter) {
      if (dateFilter.month !== null) { conditions.push(`EXTRACT(MONTH FROM occurred_at) = $${idx++}`); vals.push(dateFilter.month + 1); }
      if (dateFilter.year !== null) { conditions.push(`EXTRACT(YEAR FROM occurred_at) = $${idx++}`); vals.push(dateFilter.year); }
    } else {
      conditions.push(`(LOWER(title) LIKE $${idx} OR LOWER(body) LIKE $${idx} OR LOWER(subtype) LIKE $${idx} OR LOWER(mood) LIKE $${idx} OR EXISTS (SELECT 1 FROM unnest(tags) t WHERE LOWER(t) LIKE $${idx}))`);
      vals.push(`%${q}%`);
      idx++;
    }

    if (conditions.length) entriesQuery += ' WHERE ' + conditions.join(' AND ');
    entriesQuery += ' ORDER BY occurred_at DESC';

    const entriesRes = await this.pool.query(entriesQuery, vals);
    const entries = entriesRes.rows.map(sanitizeEntry);

    const tasksRes = await this.pool.query(`SELECT * FROM tasks WHERE LOWER(title) LIKE $1 OR LOWER(notes) LIKE $1`, [`%${q}%`]);
    const habits = (await this.listHabits()).filter((h) => `${h.title} ${h.routine}`.toLowerCase().includes(q));

    return { entries, tasks: tasksRes.rows, habits };
  }

  async getOnThisDay() {
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const y = now.getFullYear();
    const res = await this.pool.query(
      `SELECT * FROM entries WHERE EXTRACT(MONTH FROM occurred_at) = $1 AND EXTRACT(DAY FROM occurred_at) = $2 AND EXTRACT(YEAR FROM occurred_at) < $3 ORDER BY occurred_at DESC`,
      [m, d, y]
    );
    return res.rows.map(sanitizeEntry);
  }

  async getTimeline() {
    const res = await this.pool.query('SELECT * FROM entries ORDER BY occurred_at DESC');
    return res.rows.map(sanitizeEntry);
  }

  async exportAll() {
    const [profile, tasks, habits, habit_logs, entries] = await Promise.all([
      this.getProfile(),
      this.listTasks(),
      this.listHabits(),
      this.pool.query('SELECT * FROM habit_logs'),
      this.getTimeline(),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      mode: this.mode,
      profile: { name: profile.name, spaceName: profile.spaceName, tagline: profile.tagline, vaultPinHash: profile.hasVaultPin ? '***hidden***' : null },
      tasks,
      habits,
      habit_logs: habit_logs.rows,
      entries,
    };
  }
}

export async function createPostgresStore(connectionString) {
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  await pool.query('SELECT 1');
  const store = new PostgresStore(pool);
  await store.initialize();
  console.log('[alkaar] PostgreSQL store initialized');
  return store;
}