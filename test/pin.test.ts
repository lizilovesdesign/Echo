import { describe, it, expect } from 'vitest';
import {
  hashPin,
  isPinLockedOut,
  isValidPinFormat,
  verifyPinHash,
} from '@/lib/pin';

describe('PIN utilities', () => {
  it('validates 4 to 6 digit numeric PINs only', () => {
    expect(isValidPinFormat('1234')).toBe(true);
    expect(isValidPinFormat('12345')).toBe(true);
    expect(isValidPinFormat('123456')).toBe(true);
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('1234567')).toBe(false);
    expect(isValidPinFormat('12ab')).toBe(false);
    expect(isValidPinFormat('')).toBe(false);
  });

  it('hashes with unique salt and verifies matching PINs', () => {
    const hashA = hashPin('2468');
    const hashB = hashPin('2468');

    expect(hashA).not.toBe(hashB);
    expect(verifyPinHash('2468', hashA)).toBe(true);
    expect(verifyPinHash('2468', hashB)).toBe(true);
    expect(verifyPinHash('1357', hashA)).toBe(false);
  });

  it('rejects malformed stored hashes gracefully', () => {
    expect(verifyPinHash('1234', '')).toBe(false);
    expect(verifyPinHash('1234', 'not-a-valid-hash')).toBe(false);
    expect(verifyPinHash('1234', 'salt:')).toBe(false);
  });

  it('detects lockout state based on timestamp', () => {
    expect(isPinLockedOut(null)).toBe(false);
    expect(isPinLockedOut(new Date(Date.now() - 1000))).toBe(false);
    expect(isPinLockedOut(new Date(Date.now() + 60_000))).toBe(true);
  });
});
