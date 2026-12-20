import { hashSecret, verifySecret } from './crypto.js';

export class PasscodeChangeError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function createPasscodeChangeHash(currentPasscode, newPasscode, currentHash) {
  if (typeof currentPasscode !== 'string' || !currentPasscode) {
    throw new PasscodeChangeError('Current passcode is required.', 400);
  }
  if (typeof newPasscode !== 'string' || newPasscode.length < 4) {
    throw new PasscodeChangeError('New passcode must be at least 4 characters.', 400);
  }
  if (!verifySecret(currentPasscode, currentHash)) {
    throw new PasscodeChangeError('Current passcode is incorrect.', 403);
  }
  return hashSecret(newPasscode);
}
