import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from '../api.js';

const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('api client', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    localStorage.clear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should add Authorization header when token exists', async () => {
    localStorage.setItem('alkaar_token', 'test-token-123');
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: 'ok' }),
    });

    await api.health();

    expect(mockFetch).toHaveBeenCalledWith('/api/health', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer test-token-123' }),
    }));
  });

  it('should not add Authorization header when no token', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: 'ok' }),
    });

    await api.health();

    expect(mockFetch).toHaveBeenCalledWith('/api/health', expect.objectContaining({
      headers: expect.not.objectContaining({ Authorization: expect.anything() }),
    }));
  });

  it('should clear token on 401 response', async () => {
    localStorage.setItem('alkaar_token', 'test-token');
    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Unauthorized' }),
    });

    await expect(api.profile()).rejects.toThrow('Unauthorized');
    expect(localStorage.getItem('alkaar_token')).toBeNull();
  });

  it('should throw error with message from response', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Validation failed' }),
    });

    await expect(api.createTask({ title: '' })).rejects.toThrow('Validation failed');
  });

  it('should handle login and return token (caller must store)', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'new-jwt-token', user: { name: 'Test' } }),
    });

    const result = await api.login('passcode123');
    expect(result.token).toBe('new-jwt-token');
    expect(localStorage.getItem('alkaar_token')).toBeNull();
    
    api.setToken(result.token);
    expect(localStorage.getItem('alkaar_token')).toBe('new-jwt-token');
  });

  it('should submit current and new passcodes to the authenticated change endpoint', async () => {
    localStorage.setItem('alkaar_token', 'test-token');
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });

    await api.changePasscode('old-passcode', 'new-passcode');

    expect(mockFetch).toHaveBeenCalledWith('/api/auth/change-passcode', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      body: JSON.stringify({ currentPasscode: 'old-passcode', newPasscode: 'new-passcode' }),
    }));
  });

  it('should preserve the session when the current passcode is incorrect', async () => {
    localStorage.setItem('alkaar_token', 'test-token');
    mockFetch.mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: 'Current passcode is incorrect.' }),
    });

    await expect(api.changePasscode('wrong-passcode', 'new-passcode'))
      .rejects.toThrow('Current passcode is incorrect.');

    expect(localStorage.getItem('alkaar_token')).toBe('test-token');
  });

  it('should clear token on logout', () => {
    localStorage.setItem('alkaar_token', 'some-token');
    api.clearToken();
    expect(localStorage.getItem('alkaar_token')).toBeNull();
  });

  it('isAuthenticated should return true when token exists', () => {
    localStorage.setItem('alkaar_token', 'token');
    expect(api.isAuthenticated()).toBe(true);
    localStorage.removeItem('alkaar_token');
    expect(api.isAuthenticated()).toBe(false);
  });
});