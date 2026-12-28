import crypto from 'node:crypto';

const SALT_BYTES = 16;
const KEY_LENGTH = 64;

export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 5 * 60 * 1000;

/**
 * Validates that a PIN consists strictly of 4 to 6 ASCII digits.
 */
export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

/**
 * Hashes a numeric PIN with a per-user random salt using scrypt.
 * Format: `<saltHex>:<derivedKeyHex>`
 */
export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derived = crypto.scryptSync(pin, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verifies a plaintext PIN against a stored `<saltHex>:<derivedKeyHex>` hash
 * using constant-time comparison to prevent timing side-channels.
 */
export function verifyPinHash(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(pin, salt, expected.length);

  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

/**
 * Returns true if the account's PIN lock is currently in cooldown.
 */
export function isPinLockedOut(lockedUntil: Date | null): boolean {
  if (!lockedUntil) return false;
  return lockedUntil.getTime() > Date.now();
}
