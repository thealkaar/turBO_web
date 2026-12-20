const TOKEN_KEY = 'alkaar_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { headers, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) clearToken();
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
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
  setupVaultPin: (pin) => request('/api/vault-lock/setup', { method: 'POST', body: JSON.stringify({ pin }) }),
  verifyVaultPin: (pin) => request('/api/vault-lock/verify', { method: 'POST', body: JSON.stringify({ pin }) }),
  exportAll: () => request('/api/export'),
  getToken,
  setToken,
  clearToken,
  isAuthenticated: () => !!getToken(),
};