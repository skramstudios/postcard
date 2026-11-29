// Idempotent Zitadel setup for the demo stack, run by `ops.sh stack-up` inside the compose network.
// It creates a project, an OIDC app for Postcard (PKCE, no client secret) and the demo user,
// each only if missing, and prints one line on stdout: ZITADEL_CLIENT_ID=<id>. Progress goes to stderr.
import http from 'node:http';
import { readFileSync } from 'node:fs';

const issuer = new URL(process.env.ZITADEL_ISSUER);
const base = new URL(process.env.ZITADEL_INTERNAL_URL ?? issuer.origin);
const pat = readFileSync(process.env.ZITADEL_PAT_FILE ?? '/machinekey/bootstrap.pat', 'utf8').trim();
const demo = JSON.parse(readFileSync(new URL('./demo-user.json', import.meta.url), 'utf8'));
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

let app = (await call('POST', `/management/v1/projects/${projectId}/apps/_search`, byName('Postcard web'))).result?.[0];
let clientId = app?.oidcConfig?.clientId;
if (!app) {
  const made = await call('POST', `/management/v1/projects/${projectId}/apps/oidc`, {
    name: 'Postcard web',
    redirectUris,
    postLogoutRedirectUris: [`http://localhost:${process.env.POSTCARD_PORT}/`],
    responseTypes: ['OIDC_RESPONSE_TYPE_CODE'],
    grantTypes: ['OIDC_GRANT_TYPE_AUTHORIZATION_CODE'],
    appType: 'OIDC_APP_TYPE_WEB',
    authMethodType: 'OIDC_AUTH_METHOD_TYPE_NONE',
    devMode: true, // plain http redirect URIs, for localhost
    idTokenUserinfoAssertion: true, // email and name in the ID token, so the app needs no userinfo call
  });
  clientId = made.clientId;
  log('created app');
} else {
  // Keep the redirect URIs current when POSTCARD_PORT or POSTCARD_PUBLIC_URL changed since the app was made.
  await call('PUT', `/management/v1/projects/${projectId}/apps/${app.id}/oidc_config`, {
    redirectUris,
    postLogoutRedirectUris: [`http://localhost:${process.env.POSTCARD_PORT}/`],
    responseTypes: ['OIDC_RESPONSE_TYPE_CODE'],
    grantTypes: ['OIDC_GRANT_TYPE_AUTHORIZATION_CODE'],
    appType: 'OIDC_APP_TYPE_WEB',
    authMethodType: 'OIDC_AUTH_METHOD_TYPE_NONE',
    devMode: true,
    idTokenUserinfoAssertion: true,
  }).catch((err) => log(`redirect URIs left as they were (${err.message.slice(0, 80)})`));
  log('app exists');
}

const found = (await call('POST', '/management/v1/users/_search', byUserName(demo.username))).result?.[0];
if (!found) {
  await call('POST', '/management/v1/users/human/_import', {
    userName: demo.username,
    profile: { firstName: demo.firstName, lastName: demo.lastName, displayName: `${demo.firstName} ${demo.lastName}` },
    email: { email: demo.username, isEmailVerified: true },
    password: demo.password,
    passwordChangeRequired: false,
  });
  log('created demo user');
} else {
  log('demo user exists');
}

process.stdout.write(`ZITADEL_CLIENT_ID=${clientId}\n`);
