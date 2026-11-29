import { describe, expect, it } from 'vitest';
import { readSession, sign, verify } from '../../src/lib/session';
import { safeNext } from '../../src/lib/oidc';

const secret = 'test-only-key';
const who = { sub: '1', email: 'a@b.test', name: 'A', exp: 2_000_000_000 };

describe('session cookie', () => {
  it('round-trips a payload', () => {
    expect(verify(sign(who, secret), secret)).toEqual(who);
  });
  it('rejects a payload signed with another key', () => {
    expect(verify(sign(who, 'other'), secret)).toBeNull();
  });
  it('rejects a tampered body', () => {
    const [, mac] = sign(who, secret).split('.');
    const forged = Buffer.from(JSON.stringify({ ...who, sub: '2' })).toString('base64url');
    expect(verify(`${forged}.${mac}`, secret)).toBeNull();
  });
  it('rejects junk and an empty key', () => {
    expect(verify('nonsense', secret)).toBeNull();
    expect(verify(undefined, secret)).toBeNull();
    expect(verify(sign(who, secret), '')).toBeNull();
  });
  it('will not sign without a key', () => {
    expect(() => sign(who, '')).toThrow();
  });
  it('expires', () => {
    expect(readSession(sign(who, secret), secret, 1_999_999_999)).toEqual(who);
    expect(readSession(sign(who, secret), secret, 2_000_000_001)).toBeNull();
  });
});

describe('safeNext', () => {
  it('keeps same-site paths and refuses the rest', () => {
    expect(safeNext('/book/aruba/casa-divi')).toBe('/book/aruba/casa-divi');
    expect(safeNext('//evil.test')).toBe('/trips');
    expect(safeNext('https://evil.test')).toBe('/trips');
    expect(safeNext('/\\evil.test')).toBe('/trips');
    expect(safeNext(null)).toBe('/trips');
  });
});
