import { defineMiddleware } from 'astro:middleware';
import { SESSION_COOKIE, settings } from './lib/config';
import { readSession } from './lib/session';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** A form post must come from this site: its Origin is the public URL, or names the host it was sent to. */
function sameSite(origin: string | null, host: string | null): boolean {
  if (!origin) return true; // not a browser form post; the cookie is SameSite=Lax anyway
  try {
    const o = new URL(origin);
    return o.origin === new URL(settings().publicUrl).origin || o.host === host;
  } catch {
    return false;
  }
}

export const onRequest = defineMiddleware((context, next) => {
  const { request } = context;
  if (!SAFE.has(request.method) && !sameSite(request.headers.get('origin'), request.headers.get('host'))) {
    return new Response('Cross-site POST form submissions are forbidden', { status: 403 });
  }
  context.locals.user = readSession(context.cookies.get(SESSION_COOKIE)?.value, settings().sessionSecret);
  return next();
});
