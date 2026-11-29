// Authorization code flow with PKCE against Zitadel, so the app holds a client id and no client secret.
import { createHash, randomBytes } from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import { settings } from './config';

export interface LoginState {
  state: string;
  verifier: string;
  nonce: string;
  next: string;
}

const rand = () => randomBytes(24).toString('base64url');

export function newLoginState(next: string): LoginState {
  return { state: rand(), verifier: randomBytes(48).toString('base64url'), nonce: rand(), next };
}

/** Only same-site paths: "/trips" yes, "//evil.test" and "https://evil.test" no. */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/trips';
}

export function redirectUri(): string {
  return `${settings().publicUrl}/auth/callback`;
}

export function authorizeUrl(l: LoginState): string {
  const s = settings();
  const u = new URL(`${s.issuer}/oauth/v2/authorize`);
  u.search = new URLSearchParams({
    response_type: 'code',
    client_id: s.clientId,
    redirect_uri: redirectUri(),
    scope: 'openid profile email',
    state: l.state,
    nonce: l.nonce,
    code_challenge: createHash('sha256').update(l.verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString();
  return u.toString();
}

/** A POST to Zitadel by the internal address, with the Host header the instance answers to. */
function postForm(path: string, form: Record<string, string>): Promise<{ status: number; body: string }> {
  const s = settings();
  const url = new URL(`${s.idpInternalUrl}${path}`);
  const data = new URLSearchParams(form).toString();
  const lib = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(
      url,
      {
        method: 'POST',
        headers: {
          Host: new URL(s.issuer).host,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(data),
        },
        timeout: 10_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }));
      },
    );
    req.on('timeout', () => req.destroy(new Error('Zitadel did not answer')));
    req.on('error', reject);
    req.end(data);
  });
}

export interface Identity {
  sub: string;
  email: string;
  name: string;
}

/** Trades the code for tokens on the back channel, then checks the ID token's claims. */
export async function completeLogin(code: string, l: LoginState): Promise<Identity> {
  const s = settings();
  const res = await postForm('/oauth/v2/token', {
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri(),
    client_id: s.clientId,
    code_verifier: l.verifier,
  });
  if (res.status !== 200) throw new Error(`Token request failed (${res.status})`);
  const idToken = (JSON.parse(res.body) as { id_token?: string }).id_token;
  if (!idToken) throw new Error('No ID token in the answer');
  const claims = JSON.parse(Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8')) as Record<string, unknown>;
  const aud = ([] as unknown[]).concat(claims.aud);
  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== s.issuer) throw new Error('ID token issuer mismatch');
  if (!aud.includes(s.clientId)) throw new Error('ID token audience mismatch');
  if (claims.nonce !== l.nonce) throw new Error('ID token nonce mismatch');
  if (typeof claims.exp !== 'number' || claims.exp < now) throw new Error('ID token expired');
  const email = String(claims.email ?? claims.preferred_username ?? '');
  return { sub: String(claims.sub), email, name: String(claims.name ?? email) };
}
