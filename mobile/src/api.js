import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'alkaar_server_url';

const DEFAULT_BASE_URL = Platform.select({
  android: 'http://10.0.2.2:4000',
  ios: 'http://localhost:4000',
  default: 'http://localhost:4000',
});

let cachedBaseUrl = null;

export async function getServerUrl() {
  if (cachedBaseUrl) return cachedBaseUrl;
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  cachedBaseUrl = saved || DEFAULT_BASE_URL;
  return cachedBaseUrl;
}

export async function setServerUrl(url) {
  const cleaned = url.trim().replace(/\/+$/, '');
  cachedBaseUrl = cleaned;
  await AsyncStorage.setItem(STORAGE_KEY, cleaned);
  return cleaned;
}

async function request(path, options = {}) {
  const baseUrl = await getServerUrl();
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const mobileApi = {
  health: () => request('/api/health'),
  profile: () => request('/api/profile'),
  dashboard: () => request('/api/dashboard'),
  listEntries: (module) => request(`/api/entries${module ? `?module=${encodeURIComponent(module)}` : ''}`),
  createEntry: (payload) => request('/api/entries', { method: 'POST', body: JSON.stringify(payload) }),
  updateEntry: (id, patch) => request(`/api/entries/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  unlockEntry: (id, pin) => request(`/api/entries/${id}/unlock`, { method: 'POST', body: JSON.stringify({ pin }) }),
  deleteEntry: (id) => request(`/api/entries/${id}`, { method: 'DELETE' }),
  listTasks: () => request('/api/tasks'),
  createTask: (payload) => request('/api/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, patch) => request(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteTask: (id) => request(`/api/tasks/${id}`, { method: 'DELETE' }),
  listHabits: () => request('/api/habits'),
  createHabit: (payload) => request('/api/habits', { method: 'POST', body: JSON.stringify(payload) }),
  toggleHabit: (id, date) => request(`/api/habits/${id}/toggle`, { method: 'POST', body: JSON.stringify({ date }) }),
  deleteHabit: (id) => request(`/api/habits/${id}`, { method: 'DELETE' }),
  search: (q) => request(`/api/search?q=${encodeURIComponent(q)}`),
  timeline: () => request('/api/timeline'),
  onThisDay: () => request('/api/on-this-day'),
  askAi: (question) => request('/api/ai/ask', { method: 'POST', body: JSON.stringify({ question }) }),
  setupVaultPin: (pin) => request('/api/vault-lock/setup', { method: 'POST', body: JSON.stringify({ pin }) }),
};
