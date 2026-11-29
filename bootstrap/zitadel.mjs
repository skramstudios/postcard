// Idempotent Zitadel setup for the demo stack, run by `ops.sh stack-up` inside the compose network.
// It creates a project, an OIDC app for Postcard (PKCE, no client secret) and two travellers (the demo user and
// a guest, so the suite can show a resort filling up under two people),
// each only if missing, and prints one line on stdout: ZITADEL_CLIENT_ID=<id>. Progress goes to stderr.
import http from 'node:http';
import { readFileSync } from 'node:fs';

const issuer = new URL(process.env.ZITADEL_ISSUER);
const base = new URL(process.env.ZITADEL_INTERNAL_URL ?? issuer.origin);
const pat = readFileSync('/machinekey/bootstrap.pat', 'utf8').trim();
const travellers = ['demo-user.json', 'other-user.json'].map((f) => JSON.parse(readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')));
const log = (m) => process.stderr.write(`bootstrap: ${m}\n`);

const redirectUris = [`http://localhost:${process.env.POSTCARD_PORT}/auth/callback`];
if (process.env.POSTCARD_PUBLIC_URL) redirectUris.push(`${process.env.POSTCARD_PUBLIC_URL.replace(/\/$/, '')}/auth/callback`);

function call(method, path, body) {
  const data = body === undefined ? undefined : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const req = http.request(
      new URL(path, base),
      {
        method,
        headers: {
          Host: issuer.host,
          Authorization: `Bearer ${pat}`,
          'Content-Type': 'application/json',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          const json = text ? JSON.parse(text) : {};
          if (res.statusCode >= 300) reject(new Error(`${method} ${path} -> ${res.statusCode}: ${text.slice(0, 300)}`));
          else resolve(json);
        });
      },
    );
    req.on('error', reject);
    req.end(data);
  });
}

async function waitForApi() {
  for (let i = 0; i < 60; i++) {
    try {
      await call('POST', '/management/v1/projects/_search', { query: { limit: 1 } });
      return;
    } catch (err) {
      if (i === 59) throw err;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

const byName = (name) => ({ queries: [{ nameQuery: { name, method: 'TEXT_QUERY_METHOD_EQUALS' } }] });
const byUserName = (userName) => ({ queries: [{ userNameQuery: { userName, method: 'TEXT_QUERY_METHOD_EQUALS' } }] });

await waitForApi();

let project = (await call('POST', '/management/v1/projects/_search', byName('Postcard'))).result?.[0];
if (!project) {
  project = await call('POST', '/management/v1/projects', { name: 'Postcard' });
  log('created project');
}
const projectId = project.id;

const oidcConfig = {
  redirectUris,
  postLogoutRedirectUris: [`http://localhost:${process.env.POSTCARD_PORT}/`],
  responseTypes: ['OIDC_RESPONSE_TYPE_CODE'],
  grantTypes: ['OIDC_GRANT_TYPE_AUTHORIZATION_CODE'],
  appType: 'OIDC_APP_TYPE_WEB',
  authMethodType: 'OIDC_AUTH_METHOD_TYPE_NONE',
  devMode: true, // plain http redirect URIs, for localhost
  idTokenUserinfoAssertion: true, // email and name in the ID token, so the app needs no userinfo call
};

let app = (await call('POST', `/management/v1/projects/${projectId}/apps/_search`, byName('Postcard web'))).result?.[0];
let clientId = app?.oidcConfig?.clientId;
if (!app) {
  const made = await call('POST', `/management/v1/projects/${projectId}/apps/oidc`, { name: 'Postcard web', ...oidcConfig });
  clientId = made.clientId;
  log('created app');
} else {
  // Keep the redirect URIs current when POSTCARD_PORT or POSTCARD_PUBLIC_URL changed since the app was made.
  await call('PUT', `/management/v1/projects/${projectId}/apps/${app.id}/oidc_config`, oidcConfig).catch((err) =>
    log(`redirect URIs left as they were (${err.message.slice(0, 80)})`),
  );
  log('app exists');
}

const findUser = async (userName) => (await call('POST', '/management/v1/users/_search', byUserName(userName))).result?.[0];

for (const who of travellers) {
  const found = await findUser(who.username);
  if (!found) {
    await call('POST', '/management/v1/users/human/_import', {
      userName: who.username,
      profile: { firstName: who.firstName, lastName: who.lastName, displayName: `${who.firstName} ${who.lastName}` },
      email: { email: who.username, isEmailVerified: true },
      password: who.password,
      passwordChangeRequired: false,
    });
    // Zitadel's lookups trail its writes: wait until the user can be found, so a sign-in right after stack-up works.
    for (let i = 0; i < 60 && !(await findUser(who.username)); i++) await new Promise((r) => setTimeout(r, 1000));
    log(`created ${who.username}`);
  } else {
    log(`${who.username} exists`);
  }
}

process.stdout.write(`ZITADEL_CLIENT_ID=${clientId}\n`);
