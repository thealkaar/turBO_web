import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createToken, verifyToken } from '../utils/auth.js';

describe('auth utilities', () => {
  const originalSecret = process.env.AUTH_SECRET;

  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-secret-key-for-testing-only';
  });

  afterEach(() => {
    process.env.AUTH_SECRET = originalSecret;
  });

  describe('createToken / verifyToken', () => {
    it('should create and verify a valid token', () => {
      const payload = { userId: 'test-user', name: 'Test User' };
      const token = createToken(payload);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);

      const verified = verifyToken(token);
      expect(verified).toBeTruthy();
      expect(verified.userId).toBe(payload.userId);
      expect(verified.name).toBe(payload.name);
    });

    it('should reject tampered token', () => {
      const token = createToken({ userId: 'test' });
      const parts = token.split('.');
      const tampered = `${parts[0]}.${parts[1]}.invalidsignature`;
      expect(verifyToken(tampered)).toBeNull();
    });

    it('should reject expired token', () => {
      vi.useFakeTimers();
      const token = createToken({ userId: 'test' });
      vi.advanceTimersByTime(31 * 24 * 60 * 60 * 1000);
      expect(verifyToken(token)).toBeNull();
      vi.useRealTimers();
    });

    it('should reject malformed token', () => {
      expect(verifyToken('not.a.valid.token')).toBeNull();
      expect(verifyToken('')).toBeNull();
      expect(verifyToken('invalid')).toBeNull();
    });

    it('should include iat and exp in payload', () => {
      const before = Math.floor(Date.now() / 1000);
      const token = createToken({ userId: 'test' });
      const after = Math.floor(Date.now() / 1000);
      const payload = verifyToken(token);
      expect(payload.iat).toBeGreaterThanOrEqual(before);
      expect(payload.iat).toBeLessThanOrEqual(after);
      expect(payload.exp).toBe(payload.iat + 30 * 24 * 60 * 60);
    });
  });
});