import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const STORAGE_KEY = 'alkaar_server_url';
const TOKEN_KEY = 'alkaar_token';
const ANDROID_EMULATOR_URL = 'http://10.0.2.2:4000';
const CONFIGURED_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || null;

function getMetroHostUrl() {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;

  try {
    const url = new URL(hostUri.includes('://') ? hostUri : `http://${hostUri}`);
    return `http://${url.hostname}:4000`;
  } catch {
    return null;
  }
}

const METRO_HOST_URL = getMetroHostUrl();
const DEFAULT_BASE_URL =
  CONFIGURED_BASE_URL ||
  METRO_HOST_URL ||
  Platform.select({
    android: ANDROID_EMULATOR_URL,
    ios: 'http://localhost:4000',
    default: 'http://localhost:4000',
  });

let cachedBaseUrl = null;

export async function getServerUrl() {
  if (cachedBaseUrl) return cachedBaseUrl;
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  const normalizedSaved = saved?.replace(/\/+$/, '');
  const shouldReplaceEmulatorUrl =
    Platform.OS === 'android' &&
    normalizedSaved === ANDROID_EMULATOR_URL &&
    (CONFIGURED_BASE_URL || METRO_HOST_URL);

  cachedBaseUrl = shouldReplaceEmulatorUrl
    ? CONFIGURED_BASE_URL || METRO_HOST_URL
    : normalizedSaved || DEFAULT_BASE_URL;
  if (shouldReplaceEmulatorUrl) {
    await AsyncStorage.setItem(STORAGE_KEY, cachedBaseUrl);
  }
  return cachedBaseUrl;
}

export async function setServerUrl(url) {
  const cleaned = url.trim().replace(/\/+$/, '');
  cachedBaseUrl = cleaned;
  await AsyncStorage.setItem(STORAGE_KEY, cleaned);
  return cleaned;
}

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token) {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
  await clearWidgetData();
}

async function request(path, options = {}) {
  const baseUrl = await getServerUrl();
  const token = await getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { headers, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) await clearToken();
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const mobileApi = {
  health: () => request('/api/health'),
  login: (passcode) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ passcode }) }),
  setup: (data) => request('/api/auth/setup', { method: 'POST', body: JSON.stringify(data) }),
  changePasscode: (currentPasscode, newPasscode) =>
    request('/api/auth/change-passcode', {
      method: 'POST',
      body: JSON.stringify({ currentPasscode, newPasscode }),
    }),
  me: () => request('/api/auth/me'),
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
  divshiCommand: (command) => request('/api/ai/command', { method: 'POST', body: JSON.stringify({ command }) }),
  uploadPhoto: ({ dataUrl, base64, mimeType, originalName }) =>
    request('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, base64, mimeType, originalName }),
    }),
  resolvePhotoUrl: async (url) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
    const baseUrl = await getServerUrl();
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  },
  setupVaultPin: (pin) => request('/api/vault-lock/setup', { method: 'POST', body: JSON.stringify({ pin }) }),
  verifyVaultPin: (pin) => request('/api/vault-lock/verify', { method: 'POST', body: JSON.stringify({ pin }) }),
  exportAll: () => request('/api/export'),
  getToken,
  setToken,
  clearToken,
  isAuthenticated: async () => !!(await getToken()),
};

export async function updateWidgetData(tasksCount, habitsCount, streakCount, tasks = []) {
  if (Platform.OS !== 'android') return;

  const widgetModule = NativeModules.AlkaarWidgetModule;
  if (!widgetModule) return;

  const [serverUrl, token] = await Promise.all([getServerUrl(), getToken()]);
  widgetModule.updateWidget(
    tasksCount,
    habitsCount,
    streakCount,
    JSON.stringify(tasks.slice(0, 4)),
    serverUrl,
    token || ''
  );
}

export async function clearWidgetData() {
  if (Platform.OS !== 'android') return;

  NativeModules.AlkaarWidgetModule?.updateWidget(0, 0, 0, '[]', '', '');
}