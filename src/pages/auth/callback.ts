import type { APIRoute } from 'astro';
import { LOGIN_COOKIE, SESSION_COOKIE, SESSION_SECONDS, settings, signInProblem } from '../../lib/config';
import { completeLogin, safeNext, type LoginState } from '../../lib/oidc';
import { sign, verify } from '../../lib/session';

export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const problem = signInProblem();
  if (problem) return new Response(`Sign-in is not set up: ${problem}`, { status: 503 });
  const s = settings();
  const login = verify<LoginState>(cookies.get(LOGIN_COOKIE)?.value, s.sessionSecret);
  cookies.delete(LOGIN_COOKIE, { path: '/auth' });
  const code = url.searchParams.get('code');
  if (!login || !code || url.searchParams.get('state') !== login.state) {
    return new Response('Sign-in could not be completed. Start again from the home page.', { status: 400 });
  }
  try {
    const who = await completeLogin(code, login);
    const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
    cookies.set(SESSION_COOKIE, sign({ ...who, exp }, s.sessionSecret), {
      httpOnly: true,
      sameSite: 'lax',
      secure: s.secureCookies,
      path: '/',
      maxAge: SESSION_SECONDS,
    });
    return redirect(safeNext(login.next), 302);
  } catch (err) {
    console.error('sign-in failed:', err instanceof Error ? err.message : err);
    return new Response('Sign-in failed. Start again from the home page.', { status: 502 });
  }
};
