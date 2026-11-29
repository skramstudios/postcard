// Everything the app reads from its environment, in one place. Secrets arrive in the process env, never from a file.
export const SESSION_COOKIE = 'pc_session';
export const LOGIN_COOKIE = 'pc_login';
export const SESSION_SECONDS = 8 * 60 * 60;

export function settings() {
  const env = process.env;
  const publicUrl = (env.POSTCARD_PUBLIC_URL ?? `http://localhost:${env.POSTCARD_PORT ?? 8780}`).replace(/\/$/, '');
  const issuer = (env.ZITADEL_ISSUER ?? `http://localhost:${env.ZITADEL_PORT ?? 8781}`).replace(/\/$/, '');
  return {
    sessionSecret: env.SESSION_SECRET ?? '',
    clientId: env.ZITADEL_CLIENT_ID ?? '',
    publicUrl,
    issuer,
    // Where the server reaches Zitadel from inside the compose network; the Host header stays the issuer's.
    idpInternalUrl: (env.ZITADEL_INTERNAL_URL ?? issuer).replace(/\/$/, ''),
    databaseUrl: env.DATABASE_URL ?? 'postgres://postgres@localhost:5432/postcard',
    secureCookies: publicUrl.startsWith('https://'),
  };
}

/** What is missing for sign-in to work, in words for the page. */
export function signInProblem(): string | null {
  const s = settings();
  if (!s.sessionSecret) return 'SESSION_SECRET is not set.';
  if (!s.clientId) return 'ZITADEL_CLIENT_ID is not set; run stack-up.';
  return null;
}
