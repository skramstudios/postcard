// A signed cookie value: base64url(JSON) + "." + base64url(HMAC-SHA256). The key is SESSION_SECRET, from the job's env.
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface Session {
  sub: string;
  email: string;
  name: string;
  exp: number; // seconds since epoch
}

const b64 = (buf: Buffer) => buf.toString('base64url');

export function sign(payload: object, secret: string): string {
  if (!secret) throw new Error('SESSION_SECRET is not set');
  const body = b64(Buffer.from(JSON.stringify(payload)));
  return `${body}.${b64(createHmac('sha256', secret).update(body).digest())}`;
}

/** The payload when the signature holds, else null. Expiry is the caller's check. */
export function verify<T>(value: string | undefined, secret: string): T | null {
  if (!value || !secret) return null;
  const [body, mac, extra] = value.split('.');
  if (!body || !mac || extra !== undefined) return null;
  const want = createHmac('sha256', secret).update(body).digest();
  const got = Buffer.from(mac, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function readSession(value: string | undefined, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): Session | null {
  const s = verify<Session>(value, secret);
  return s && typeof s.sub === 'string' && s.exp > nowSeconds ? s : null;
}
