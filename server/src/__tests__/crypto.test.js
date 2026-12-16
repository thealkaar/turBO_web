import { describe, it, expect } from 'vitest';
import { hashSecret, verifySecret, encryptText, decryptText } from '../utils/crypto.js';

describe('crypto utilities', () => {
  describe('hashSecret / verifySecret', () => {
    it('should hash and verify a secret', () => {
      const secret = 'my-secret-passcode-123';
      const hash = hashSecret(secret);
      expect(hash).toContain(':');
      expect(verifySecret(secret, hash)).toBe(true);
    });

    it('should not verify wrong secret', () => {
      const hash = hashSecret('correct-passcode');
      expect(verifySecret('wrong-passcode', hash)).toBe(false);
    });

    it('should generate different hashes for same secret', () => {
      const secret = 'test-secret';
      const hash1 = hashSecret(secret);
      const hash2 = hashSecret(secret);
      expect(hash1).not.toBe(hash2);
      expect(verifySecret(secret, hash1)).toBe(true);
      expect(verifySecret(secret, hash2)).toBe(true);
    });
  });

  describe('encryptText / decryptText', () => {
    it('should encrypt and decrypt text', () => {
      const plaintext = 'This is a secret message with unicode: 🌟💫';
      const pin = 'vault-pin-456';
      const encrypted = encryptText(plaintext, pin);
      expect(encrypted).toHaveProperty('alg', 'aes-256-gcm');
      expect(encrypted).toHaveProperty('salt');
      expect(encrypted).toHaveProperty('iv');
      expect(encrypted).toHaveProperty('tag');
      expect(encrypted).toHaveProperty('ciphertext');
      const decrypted = decryptText(encrypted, pin);
      expect(decrypted).toBe(plaintext);
    });

    it('should fail to decrypt with wrong PIN', () => {
      const plaintext = 'Secret message';
      const encrypted = encryptText(plaintext, 'correct-pin');
      expect(() => decryptText(encrypted, 'wrong-pin')).toThrow();
    });

    it('should produce different ciphertext each time', () => {
      const plaintext = 'Same message';
      const pin = 'same-pin';
      const enc1 = encryptText(plaintext, pin);
      const enc2 = encryptText(plaintext, pin);
      expect(enc1.ciphertext).not.toBe(enc2.ciphertext);
      expect(enc1.salt).not.toBe(enc2.salt);
      expect(enc1.iv).not.toBe(enc2.iv);
      expect(decryptText(enc1, pin)).toBe(plaintext);
      expect(decryptText(enc2, pin)).toBe(plaintext);
    });
  });
});