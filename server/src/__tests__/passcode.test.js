import { describe, expect, it } from 'vitest';
import { hashSecret, verifySecret } from '../utils/crypto.js';
import { createPasscodeChangeHash, PasscodeChangeError } from '../utils/passcode.js';

describe('passcode changes', () => {
  it('updates the stored hash only when the current passcode is correct', () => {
    const currentHash = hashSecret('old-passcode');
    const nextHash = createPasscodeChangeHash('old-passcode', 'new-passcode', currentHash);

    expect(verifySecret('new-passcode', nextHash)).toBe(true);
    expect(verifySecret('old-passcode', nextHash)).toBe(false);
  });

  it('rejects an incorrect current passcode', () => {
    const currentHash = hashSecret('old-passcode');

    expect(() => createPasscodeChangeHash('wrong-passcode', 'new-passcode', currentHash))
      .toThrowError(new PasscodeChangeError('Current passcode is incorrect.', 403));
  });

  it('rejects a new passcode shorter than four characters', () => {
    const currentHash = hashSecret('old-passcode');

    expect(() => createPasscodeChangeHash('old-passcode', '123', currentHash))
      .toThrowError(new PasscodeChangeError('New passcode must be at least 4 characters.', 400));
  });
});
