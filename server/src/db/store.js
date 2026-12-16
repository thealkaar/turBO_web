import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createInitialSeed } from './seed.js';
import { encryptText, decryptText, hashSecret, verifySecret } from '../utils/crypto.js';
import { createPostgresStore } from './postgres.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'alkaar-db.json');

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
  return {
    ...entry,
    body: '',
    locked: true,
  };
}

function computeStreak(habitId, logs) {
  const doneDates = new Set(
    logs.filter((l) => l.habit_id === habitId && l.completed).map((l) => l.log_date)
  );
  let streak = 0;
  const cursor = new Date();
  const todayStr = cursor.toISOString().slice(0, 10);
  if (!doneDates.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!doneDates.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

class LocalJsonStore {
  constructor() {
    this.mode = 'local-json';
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
      this.data = createInitialSeed();
      this.persist();
    } else {
      this.data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  }

  persist() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
  }

  async getProfile() {
    const { name, spaceName, tagline, vaultPinHash, passcodeHash } = this.data.profile;
    return { name, spaceName, tagline, hasVaultPin: Boolean(vaultPinHash), passcodeHash };
  }

  async updateProfile(patch) {
    this.data.profile = { ...this.data.profile, ...patch };
    this.persist();
    const { name, spaceName, tagline, vaultPinHash, passcodeHash } = this.data.profile;
    return { name, spaceName, tagline, hasVaultPin: Boolean(vaultPinHash), passcodeHash };
  }

  async setupVaultPin(pin) {
    this.data.profile.vaultPinHash = hashSecret(pin);
    this.persist();
    return { hasVaultPin: true };
  }

  async verifyVaultPin(pin) {
    if (!this.data.profile.vaultPinHash) return true;
    return verifySecret(pin, this.data.profile.vaultPinHash);
  }

  async listEntries({ module, subtype, tag } = {}) {
    let items = [...this.data.entries];
    if (module) items = items.filter((e) => e.module === module);
    if (subtype) items = items.filter((e) => e.subtype === subtype);
    if (tag) items = items.filter((e) => (e.tags || []).includes(tag));
    items.sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at));
    return items.map(sanitizeEntry);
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

    const entry = {
      id: crypto.randomUUID(),
      module: payload.module || 'journal',
      subtype: payload.subtype || 'note',
      title: payload.title || 'Untitled',
      body,
      mood: payload.mood || null,
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      is_private: isPrivate,
      encrypted_payload,
      metadata: payload.metadata || {},
      occurred_at: payload.occurred_at || now,
      created_at: now,
      updated_at: now,
    };

    this.data.entries.unshift(entry);
    this.persist();
    return sanitizeEntry(entry);
  }

  async updateEntry(id, patch) {
    const idx = this.data.entries.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    const current = this.data.entries[idx];
    const updated = {
      ...current,
      ...patch,
      metadata: patch.metadata ? { ...current.metadata, ...patch.metadata } : current.metadata,
      updated_at: new Date().toISOString(),
    };
    this.data.entries[idx] = updated;
    this.persist();
    return sanitizeEntry(updated);
  }

  async unlockEntry(id, pin) {
    const entry = this.data.entries.find((e) => e.id === id);
    if (!entry) return null;
    if (!entry.is_private || !entry.encrypted_payload) return entry;
    const body = decryptText(entry.encrypted_payload, pin);
    return { ...entry, body, locked: false };
  }

  async deleteEntry(id) {
    const before = this.data.entries.length;
    this.data.entries = this.data.entries.filter((e) => e.id !== id);
    this.persist();
    return this.data.entries.length < before;
  }

  async listTasks() {
    return [...this.data.tasks].sort((a, b) => Number(a.completed) - Number(b.completed));
  }

  async createTask(payload) {
    const task = {
      id: crypto.randomUUID(),
      title: payload.title,
      notes: payload.notes || '',
      due_date: payload.due_date || new Date().toISOString().slice(0, 10),
      priority: payload.priority || 'medium',
      completed: false,
      completed_at: null,
      created_at: new Date().toISOString(),
    };
    this.data.tasks.unshift(task);
    this.persist();
    return task;
  }

  async updateTask(id, patch) {
    const idx = this.data.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const current = this.data.tasks[idx];
    const completed = patch.completed !== undefined ? patch.completed : current.completed;
    const updated = {
      ...current,
      ...patch,
      completed,
      completed_at: completed ? current.completed_at || new Date().toISOString() : null,
    };
    this.data.tasks[idx] = updated;
    this.persist();
    return updated;
  }

  async deleteTask(id) {
    const before = this.data.tasks.length;
    this.data.tasks = this.data.tasks.filter((t) => t.id !== id);
    this.persist();
    return this.data.tasks.length < before;
  }

  async listHabits() {
    const today = new Date().toISOString().slice(0, 10);
    return this.data.habits.map((h) => {
      const completedToday = this.data.habit_logs.some(
        (l) => l.habit_id === h.id && l.log_date === today && l.completed
      );
      const recentDates = this.data.habit_logs
        .filter((l) => l.habit_id === h.id && l.completed)
        .map((l) => l.log_date);
      return {
        ...h,
        completedToday,
        streak: computeStreak(h.id, this.data.habit_logs),
        completedDates: recentDates,
      };
    });
  }

  async createHabit(payload) {
    const habit = {
      id: crypto.randomUUID(),
      title: payload.title,
      routine: payload.routine || 'anytime',
      target_days_per_week: Number(payload.target_days_per_week) || 7,
    };
    this.data.habits.push(habit);
    this.persist();
    return { ...habit, completedToday: false, streak: 0, completedDates: [] };
  }

  async toggleHabit(id, dateStr) {
    const targetDate = dateStr || new Date().toISOString().slice(0, 10);
    const idx = this.data.habit_logs.findIndex(
      (l) => l.habit_id === id && l.log_date === targetDate
    );
    if (idx !== -1) {
      this.data.habit_logs.splice(idx, 1);
    } else {
      this.data.habit_logs.push({ habit_id: id, log_date: targetDate, completed: true });
    }
    this.persist();
    const all = await this.listHabits();
    return all.find((h) => h.id === id) || null;
  }

  async deleteHabit(id) {
    const before = this.data.habits.length;
    this.data.habits = this.data.habits.filter((h) => h.id !== id);
    this.data.habit_logs = this.data.habit_logs.filter((l) => l.habit_id !== id);
    this.persist();
    return this.data.habits.length < before;
  }

  async globalSearch(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return { entries: [], tasks: [], habits: [] };
    const dateFilter = parseMonthYearQuery(q);

    const entries = this.data.entries
      .filter((e) => {
        if (dateFilter) {
          const d = new Date(e.occurred_at);
          const monthOk = dateFilter.month === null || d.getMonth() === dateFilter.month;
          const yearOk = dateFilter.year === null || d.getFullYear() === dateFilter.year;
          if (monthOk && yearOk) return true;
        }
        const hay = `${e.title} ${e.is_private ? '' : e.body} ${e.subtype} ${e.mood || ''} ${(e.tags || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .map(sanitizeEntry);

    const tasks = this.data.tasks.filter((t) =>
      `${t.title} ${t.notes}`.toLowerCase().includes(q)
    );
    const habits = (await this.listHabits()).filter((h) =>
      `${h.title} ${h.routine}`.toLowerCase().includes(q)
    );
    return { entries, tasks, habits };
  }

  async getOnThisDay() {
    const now = new Date();
    const m = now.getMonth();
    const d = now.getDate();
    const y = now.getFullYear();
    return this.data.entries
      .filter((e) => {
        const dt = new Date(e.occurred_at);
        return dt.getMonth() === m && dt.getDate() === d && dt.getFullYear() < y;
      })
      .sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at))
      .map(sanitizeEntry);
  }

  async getTimeline() {
    return [...this.data.entries]
      .sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at))
      .map(sanitizeEntry);
  }

  async exportAll() {
    return {
      exportedAt: new Date().toISOString(),
      mode: this.mode,
      ...this.data,
    };
  }
}

export async function createStore() {
  if (process.env.DATABASE_URL) {
    try {
      return await createPostgresStore(process.env.DATABASE_URL);
    } catch (err) {
      if (process.env.NODE_ENV === 'production') throw err;
      console.warn('[alkaar] PostgreSQL unavailable, falling back to local JSON store:', err.message);
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL must be configured in production.');
  }
  return new LocalJsonStore();
}
