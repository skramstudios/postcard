import type { APIRoute } from 'astro';
import { LOGIN_COOKIE, settings, signInProblem } from '../../lib/config';
import { authorizeUrl, newLoginState, safeNext } from '../../lib/oidc';
import { sign } from '../../lib/session';

export const GET: APIRoute = ({ url, cookies, redirect }) => {
  const problem = signInProblem();
  if (problem) return new Response(`Sign-in is not set up: ${problem}`, { status: 503 });
  const s = settings();
  const login = newLoginState(safeNext(url.searchParams.get('next')));
  cookies.set(LOGIN_COOKIE, sign(login, s.sessionSecret), {
    httpOnly: true,
    sameSite: 'lax',
    secure: s.secureCookies,
    path: '/auth',
    maxAge: 600,
  });
  return redirect(authorizeUrl(login), 302);
};
