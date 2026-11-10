// Offline tests for the setup scripts OpenTofu cannot replace: infra/bootstrap.sh,
// scripts/ops/{uptimerobot,brevo}-setup.sh, scripts/ops/neon-auth-setup.mjs, scripts/ops/vapid-keys.mjs,
// scripts/ops/digest-{collect,render,send} and scripts/workers-deploy.mjs
// (with a stub wrangler on PATH). Each script runs for real against a mock HTTP server started
// here, so argument handling, find-or-create idempotency and secret hygiene are exercised without
// any vendor account.
//
//   node --test infra/test/ops-scripts.test.mjs
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Starts a mock vendor API; `handler(req, url, body, state)` returns [status, json]. */
async function mock(handler) {
  const state = { requests: [] };
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const url = new URL(req.url, 'http://mock');
    const body = raw ? JSON.parse(raw) : undefined;
    state.requests.push({
      method: req.method,
      path: url.pathname + url.search,
      headers: req.headers,
      body,
    });
    const [status, json] = handler(req, url, body, state);
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(json));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  state.url = `http://127.0.0.1:${server.address().port}`;
  state.close = () => server.close();
  state.count = (method) => state.requests.filter((r) => r.method === method).length;
  return state;
}

/** Runs `command file args` with a clean environment (no .env, no inherited secrets). */
function exec(command, file, args, env) {
  return new Promise((resolve) => {
    execFile(
      command,
      [file, ...args],
      { env: { PATH: process.env.PATH, HOME: process.env.HOME, ENV_FILE: '/nonexistent', ...env } },
      (error, stdout, stderr) =>
        resolve({ code: error ? error.code : 0, stdout, stderr, all: stdout + stderr }),
    );
  });
}

const run = (script, args, env) => exec('bash', join(root, script), args, env);
const runNode = (script, args, env) => exec('node', script, args, env);

/** Like `exec`, with `input` written to the script's stdin. */
function execWithInput(command, file, args, env, input) {
  return new Promise((resolve) => {
    const child = spawn(command, [file, ...args], {
      env: { PATH: process.env.PATH, HOME: process.env.HOME, ENV_FILE: '/nonexistent', ...env },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('close', (code) => resolve({ code, stdout, stderr, all: stdout + stderr }));
    // A script that refuses its environment exits before reading its input: not a test failure.
    child.stdin.on('error', (error) => {
      if (error.code !== 'EPIPE') throw error;
    });
    child.stdin.end(input);
  });
}

describe('uptimerobot-setup.sh', () => {
  const key = 'ur-secret-key-123';
  const baseEnv = (api) => ({
    UPTIMEROBOT_API_KEY: key,
    PROD_API_URL: 'https://stamina-api.example.workers.dev/',
    ALERT_EMAIL: 'Vang@Example.com',
    UPTIMEROBOT_API_BASE: `${api.url}/v3`,
  });
  const handler = (_req, url, body, state) => {
    state.contacts ??= [];
    state.monitors ??= [];
    const { pathname, searchParams } = url;
    const method = _req.method;
    if (pathname === '/v3/user/me') return [200, { email: 'owner@example.com' }];
    if (pathname === '/v3/alert-contacts' && method === 'GET') {
      if (state.paginate && !searchParams.has('cursor'))
        return [200, { nextLink: '7', data: state.contacts.slice(0, 1) }];
      return [
        200,
        { nextLink: null, data: state.paginate ? state.contacts.slice(1) : state.contacts },
      ];
    }
    if (pathname === '/v3/alert-contacts' && method === 'POST') {
      const contact = { id: 100 + state.contacts.length, ...body };
      state.contacts.push(contact);
      return [201, contact];
    }
    if (pathname === '/v3/monitors' && method === 'GET')
      return [200, { nextLink: null, data: state.monitors }];
    if (pathname === '/v3/monitors' && method === 'POST') {
      const monitor = { id: 500 + state.monitors.length, ...body };
      state.monitors.push(monitor);
      return [201, monitor];
    }
    const match = pathname.match(/^\/v3\/monitors\/(\d+)$/);
    if (match && method === 'PATCH') {
      const monitor = state.monitors.find((m) => String(m.id) === match[1]);
      Object.assign(monitor, body);
      return [200, monitor];
    }
    return [404, { code: 'not_found' }];
  };

  it('--dry-run sends nothing and needs no key', async () => {
    const api = await mock(handler);
    const result = await run('scripts/ops/uptimerobot-setup.sh', ['--dry-run'], {
      ...baseEnv(api),
      UPTIMEROBOT_API_KEY: '',
    });
    api.close();
    assert.equal(result.code, 0);
    assert.equal(api.requests.length, 0);
    assert.match(result.stdout, /POST .*\/monitors/);
    assert.match(result.stdout, /"interval":300/);
    assert.match(result.stdout, /https:\/\/stamina-api\.example\.workers\.dev\/health/);
  });

  it('rejects unknown arguments, a non-https URL and a bad email', async () => {
    const api = await mock(handler);
    api.close();
    assert.equal((await run('scripts/ops/uptimerobot-setup.sh', ['--nope'], baseEnv(api))).code, 2);
    assert.equal(
      (
        await run('scripts/ops/uptimerobot-setup.sh', ['--dry-run'], {
          ...baseEnv(api),
          PROD_API_URL: 'http://x.test',
        })
      ).code,
      2,
    );
    assert.equal(
      (
        await run('scripts/ops/uptimerobot-setup.sh', ['--dry-run'], {
          ...baseEnv(api),
          ALERT_EMAIL: 'nope',
        })
      ).code,
      2,
    );
  });

  it('creates the contact and the monitor once, then reports up to date', async () => {
    const api = await mock(handler);
    const first = await run('scripts/ops/uptimerobot-setup.sh', [], baseEnv(api));
    assert.equal(first.code, 0, first.all);
    assert.match(first.stdout, /created alert contact/);
    assert.match(first.stdout, /created monitor/);
    const monitor = api.monitors[0];
    assert.equal(monitor.url, 'https://stamina-api.example.workers.dev/health');
    assert.equal(monitor.interval, 300);
    assert.equal(monitor.type, 'HTTP');
    assert.deepEqual(monitor.assignedAlertContacts, [
      { alertContactId: 100, threshold: 0, recurrence: 0 },
    ]);
    assert.equal(api.contacts[0].value, 'Vang@Example.com');

    const writes = api.requests.filter((r) => r.method !== 'GET').length;
    const second = await run('scripts/ops/uptimerobot-setup.sh', [], baseEnv(api));
    api.close();
    assert.equal(second.code, 0, second.all);
    assert.match(second.stdout, /exists \(id 100\)/);
    assert.match(second.stdout, /up to date/);
    assert.equal(
      api.requests.filter((r) => r.method !== 'GET').length,
      writes,
      'second run must not write',
    );
    for (const r of api.requests) assert.equal(r.headers.authorization, `Bearer ${key}`);
    assert.ok(
      !first.all.includes(key) && !second.all.includes(key),
      'the key must never be printed',
    );
  });

  it('reuses an existing contact (case-insensitive, across pages) and patches drift', async () => {
    const api = await mock(handler);
    api.paginate = true;
    api.contacts = [
      { id: 1, type: 'Email', value: 'other@example.com' },
      { id: 2, type: 'Email', value: 'vang@example.com' },
    ];
    api.monitors = [
      {
        id: 9,
        friendlyName: 'stamina-api /health',
        url: 'https://old.example.com/health',
        interval: 60,
        assignedAlertContacts: [{ alertContactId: 1, threshold: 0, recurrence: 0 }],
      },
    ];
    const result = await run('scripts/ops/uptimerobot-setup.sh', [], baseEnv(api));
    api.close();
    assert.equal(result.code, 0, result.all);
    assert.equal(api.count('POST'), 0);
    assert.match(result.stdout, /exists \(id 2\)/);
    assert.match(result.stdout, /updated monitor/);
    assert.equal(api.monitors[0].url, 'https://stamina-api.example.workers.dev/health');
    assert.equal(api.monitors[0].interval, 300);
    assert.deepEqual(
      api.monitors[0].assignedAlertContacts.map((c) => c.alertContactId).sort(),
      [1, 2],
      'existing contacts are kept',
    );
  });

  it('fails clearly when the key is rejected', async () => {
    const api = await mock(() => [401, { code: '000-001' }]);
    const result = await run('scripts/ops/uptimerobot-setup.sh', [], baseEnv(api));
    api.close();
    assert.equal(result.code, 1);
    assert.match(result.stderr, /HTTP 401/);
  });
});

describe('brevo-setup.sh', () => {
  const key = 'xkeysib-secret-456';
  const account = {
    email: 'owner@example.com',
    relay: {
      enabled: true,
      data: { relay: 'smtp-relay.brevo.com', port: 587, userName: 'owner@example.com' },
    },
  };
  const handler = (account_) => (req, url, body, state) => {
    state.senders ??= [];
    if (url.pathname === '/v3/account') return [200, account_];
    if (url.pathname === '/v3/senders' && req.method === 'GET')
      return [200, { senders: state.senders }];
    if (url.pathname === '/v3/senders' && req.method === 'POST') {
      state.senders.push({ id: 7, active: false, ...body });
      return [201, { id: 7 }];
    }
    return [404, {}];
  };
  const envFor = (api) => ({
    BREVO_API_KEY: key,
    SENDER_EMAIL: 'hello@example.eu',
    BREVO_API_BASE: `${api.url}/v3`,
  });

  it('--dry-run sends nothing', async () => {
    const api = await mock(handler(account));
    const result = await run('scripts/ops/brevo-setup.sh', ['--dry-run'], {
      ...envFor(api),
      BREVO_API_KEY: '',
    });
    api.close();
    assert.equal(result.code, 0);
    assert.equal(api.requests.length, 0);
    assert.match(result.stdout, /POST .*\/senders/);
  });

  it('creates the sender once and prints the SMTP settings without the key', async () => {
    const api = await mock(handler(account));
    const first = await run('scripts/ops/brevo-setup.sh', [], envFor(api));
    const second = await run('scripts/ops/brevo-setup.sh', [], envFor(api));
    api.close();
    assert.equal(first.code, 0, first.all);
    assert.match(first.stdout, /created sender hello@example\.eu/);
    assert.match(first.stdout, /host\s+smtp-relay\.brevo\.com/);
    assert.match(first.stdout, /port\s+587/);
    assert.match(first.stdout, /login\s+owner@example\.com/);
    assert.equal(second.code, 0, second.all);
    assert.match(second.stdout, /sender hello@example\.eu exists/);
    assert.equal(api.count('POST'), 1, 'the second run must not create again');
    for (const r of api.requests) assert.equal(r.headers['api-key'], key);
    assert.ok(
      !first.all.includes(key) && !second.all.includes(key),
      'the key must never be printed',
    );
  });

  it('fails when the SMTP relay is not enabled', async () => {
    const api = await mock(
      handler({ ...account, relay: { enabled: false, data: account.relay.data } }),
    );
    const result = await run('scripts/ops/brevo-setup.sh', [], envFor(api));
    api.close();
    assert.equal(result.code, 1);
    assert.match(result.stderr, /relay is not enabled/);
    assert.equal(api.count('POST'), 0);
  });

  it('rejects a malformed sender address', async () => {
    const result = await run('scripts/ops/brevo-setup.sh', ['--dry-run'], { SENDER_EMAIL: 'nope' });
    assert.equal(result.code, 2);
  });
});

describe('neon-auth-setup.mjs', () => {
  const script = join(root, 'scripts/ops/neon-auth-setup.mjs');
  const apiKey = 'napi-secret-key-111';
  const smtpKey = 'xsmtp-secret-222';
  const googleSecret = 'GOCSPX-secret-333';
  const baseUrl = 'https://ep-test.neonauth.eu-central-1.aws.neon.tech/neondb/auth';
  const prefix = '/api/v2/projects/proj-1/branches';

  /** A Neon project with branches dev (br-dev-1) and main (br-main-1); `auth` maps branch id -> state. */
  const neon = () => {
    const auth = {};
    // Every branch has a read-write compute endpoint unless a test removes it.
    const endpoints = {
      'br-dev-1': [{ id: 'ep-dev-1', type: 'read_write', current_state: 'idle' }],
      'br-main-1': [{ id: 'ep-main-1', type: 'read_write', current_state: 'idle' }],
      'br-pr-7': [{ id: 'ep-pr-7', type: 'read_write', current_state: 'idle' }],
    };
    const state = { auth, endpoints };
    return [
      (req, url, body) => {
        const path = url.pathname;
        if (path === '/api/v2/projects/proj-1/endpoints' && req.method === 'POST') {
          const created = {
            id: `ep-new-${body.endpoint.branch_id}`,
            ...body.endpoint,
            current_state: 'init',
          };
          endpoints[body.endpoint.branch_id] = [created];
          return [201, { endpoint: created }];
        }
        if (path.startsWith('/api/v2/projects/proj-1/endpoints/')) {
          const id = path.split('/').pop();
          const found = Object.values(endpoints)
            .flat()
            .find((e) => e.id === id);
          if (!found) return [404, {}];
          found.current_state = 'idle';
          return [200, { endpoint: found }];
        }
        if (!path.startsWith(prefix)) return [404, {}];
        const rest = path.slice(prefix.length);
        const branches = [
          { id: 'br-dev-1', name: 'dev' },
          { id: 'br-main-1', name: 'main' },
          { id: 'br-pr-7', name: 'preview/pr-7' },
        ];
        if (rest === '') return [200, { branches }];
        const [, id, ...tail] = rest.split('/');
        const branch = branches.find((b) => b.id === id);
        if (!branch) return [404, { code: 'NOT_FOUND' }];
        if (tail.length === 0) return [200, { branch }];
        if (tail[0] === 'endpoints') return [200, { endpoints: endpoints[id] ?? [] }];
        if (tail[0] !== 'auth') return [404, {}];
        const section = tail.slice(1).join('/');
        const a = auth[id];
        if (section === '') {
          if (req.method === 'GET') return a ? [200, a.info] : [404, { code: 'AUTH_NOT_ENABLED' }];
          if (a) return [409, { code: 'CONFLICT', message: 'Neon Auth is already enabled' }];
          auth[id] = {
            info: { auth_provider: 'better_auth', base_url: `${baseUrl}/${id}` },
            domains: [],
            providers: [{ id: 'google', type: 'shared' }],
            patches: {},
          };
          return [201, auth[id].info];
        }
        if (!a) return [404, { code: 'AUTH_NOT_ENABLED' }];
        if (section === 'domains' && req.method === 'GET') return [200, { domains: a.domains }];
        if (section === 'domains') {
          a.domains.push({ domain: body.domain, auth_provider: body.auth_provider });
          return [201, {}];
        }
        if (section === 'oauth_providers' && req.method === 'GET')
          return [200, { providers: a.providers }];
        if (section === 'oauth_providers') {
          a.providers.push({ id: body.id, type: 'standard' });
          return [200, body];
        }
        if (section.startsWith('oauth_providers/')) {
          a.patches[section] = body;
          return [200, body];
        }
        if (req.method === 'PATCH') {
          a.patches[section] = body;
          return [200, body];
        }
        return [404, {}];
      },
      state,
    ];
  };
  const start = async (initial) => {
    const [handler, state] = neon(initial);
    const api = await mock(handler);
    return { api, state };
  };
  const envFor = (api, extra = {}) => ({
    NEON_API_KEY: apiKey,
    NEON_PROJECT_ID: 'proj-1',
    NEON_API_BASE: `${api.url}/api/v2`,
    BREVO_SMTP_LOGIN: 'login@smtp-brevo.com',
    BREVO_SMTP_KEY: smtpKey,
    SENDER_EMAIL: 'hello@example.eu',
    ...extra,
  });
  const google = { GOOGLE_OAUTH_CLIENT_ID: 'client-123', GOOGLE_OAUTH_CLIENT_SECRET: googleSecret };
  const secrets = [apiKey, smtpKey, googleSecret];
  const noSecrets = (result) => {
    for (const secret of secrets) assert.ok(!result.all.includes(secret), `leaked ${secret}`);
  };
  const sent = (api, method, suffix) =>
    api.requests.filter((r) => r.method === method && r.path.endsWith(suffix));

  it('creates a read-write endpoint on a branch that has none, and leaves an existing one alone', async () => {
    const { api, state } = await start();
    state.endpoints['br-dev-1'] = [];
    const first = await runNode(script, ['--branch', 'dev'], {
      ...envFor(api, { NEON_ENDPOINT_POLL_MS: '1' }),
      ...google,
    });
    assert.equal(first.code, 0, first.all);
    const created = api.requests.filter(
      (r) => r.method === 'POST' && r.path === '/api/v2/projects/proj-1/endpoints',
    );
    assert.equal(created.length, 1);
    assert.deepEqual(created[0].body.endpoint, {
      branch_id: 'br-dev-1',
      type: 'read_write',
    });
    assert.match(first.stdout, /created a read-write compute endpoint/);
    // Auth is enabled only after the endpoint exists.
    const order = api.requests.map((r) => `${r.method} ${r.path}`);
    assert.ok(
      order.indexOf('POST /api/v2/projects/proj-1/endpoints') <
        order.indexOf('POST /api/v2/projects/proj-1/branches/br-dev-1/auth'),
    );

    const again = await runNode(script, ['--branch', 'dev'], envFor(api, google));
    api.close();
    assert.equal(again.code, 0, again.all);
    assert.equal(
      api.requests.filter(
        (r) => r.method === 'POST' && r.path.endsWith('/projects/proj-1/endpoints'),
      ).length,
      1,
    );
    noSecrets(first);
  });

  it('--dry-run sends nothing, needs no keys and redacts secrets', async () => {
    const api = await mock(() => [500, {}]);
    const result = await runNode(script, ['--branch', 'main', '--dry-run'], {
      BREVO_SMTP_KEY: smtpKey,
      SENDER_EMAIL: 'hello@example.eu',
      PROD_WEB_URL: 'https://stamina-web.pages.dev',
      NEON_API_BASE: `${api.url}/api/v2`,
      ...google,
    });
    api.close();
    assert.equal(result.code, 0, result.all);
    assert.equal(api.requests.length, 0);
    assert.match(result.stdout, /POST .*\/auth\/domains/);
    assert.match(result.stdout, /"domain":"https:\/\/stamina-web\.pages\.dev"/);
    assert.match(result.stdout, /"host":"smtp-relay\.brevo\.com","port":587/);
    assert.match(result.stdout, /"allow_localhost":false/);
    assert.match(result.stdout, /"client_secret":"<redacted>"/);
    noSecrets(result);
  });

  it('configures the dev branch, then reports everything up to date', async () => {
    const { api, state } = await start();
    const first = await runNode(script, [], envFor(api, google));
    const second = await runNode(script, [], envFor(api, google));
    api.close();
    assert.equal(first.code, 0, first.all);
    assert.match(first.stdout, /enabled just now/);
    assert.match(second.stdout, /already enabled/);
    assert.equal(sent(api, 'POST', '/br-dev-1/auth').length, 1, 'Auth is enabled once');
    const a = state.auth['br-dev-1'];
    assert.deepEqual(a.patches.email_and_password, { enabled: true });
    assert.deepEqual(a.patches.allow_localhost, { allow_localhost: true });
    assert.deepEqual(a.patches.email_provider, {
      type: 'standard',
      host: 'smtp-relay.brevo.com',
      port: 587,
      username: 'login@smtp-brevo.com',
      password: smtpKey,
      sender_email: 'hello@example.eu',
      sender_name: 'Stamina',
    });
    assert.deepEqual(a.patches['oauth_providers/google'], {
      client_id: 'client-123',
      client_secret: googleSecret,
    });
    assert.equal(
      sent(api, 'POST', '/oauth_providers').length,
      0,
      'the shared Google entry is patched',
    );
    assert.match(first.stdout, new RegExp(`NEON_AUTH_BASE_URL\\s+${baseUrl}/br-dev-1`));
    assert.match(first.stdout, new RegExp(`redirect URI\\s+${baseUrl}/br-dev-1/callback/google`));
    for (const r of api.requests) assert.equal(r.headers.authorization, `Bearer ${apiKey}`);
    noSecrets(first);
    noSecrets(second);
  });

  it('trusts the web origins once, blocks localhost and adds Google when it is not listed', async () => {
    const { api, state } = await start();
    state.auth['br-main-1'] = {
      info: { base_url: `${baseUrl}/br-main-1` },
      domains: [{ domain: 'https://stamina-web.pages.dev/' }],
      providers: [],
      patches: {},
    };
    const env = envFor(api, {
      ...google,
      WEB_ORIGINS: 'https://stamina-web.pages.dev, https://www.example.eu',
    });
    const first = await runNode(script, ['--branch', 'main'], env);
    const second = await runNode(script, ['--branch', 'main'], env);
    api.close();
    assert.equal(first.code, 0, first.all);
    const posted = sent(api, 'POST', '/auth/domains').map((r) => r.body.domain);
    assert.deepEqual(posted, ['https://www.example.eu'], 'present domains are not added again');
    assert.deepEqual(state.auth['br-main-1'].patches.allow_localhost, { allow_localhost: false });
    assert.equal(sent(api, 'POST', '/oauth_providers').length, 1);
    assert.match(first.stdout, /gh variable set NEON_AUTH_BASE_URL --body '.*\/br-main-1'/);
    assert.match(second.stdout, /trusted domain present\s+https:\/\/www\.example\.eu/);
  });

  it('skips Google with a clear note when no client is configured', async () => {
    const { api, state } = await start();
    const result = await runNode(script, [], envFor(api));
    api.close();
    assert.equal(result.code, 0, result.all);
    assert.match(result.stdout, /Google OAuth\s+skipped: GOOGLE_OAUTH_CLIENT_ID/);
    assert.equal(state.auth['br-dev-1'].patches['oauth_providers/google'], undefined);
    assert.equal(sent(api, 'GET', '/oauth_providers').length, 0);
  });

  it('falls back to reading the integration when enabling says it is already enabled', async () => {
    let gets = 0;
    const api = await mock((req, url) => {
      const path = url.pathname.slice('/api/v2'.length);
      if (path === '/projects/proj-1/branches/br-dev-1')
        return [200, { branch: { id: 'br-dev-1', name: 'dev' } }];
      if (path.endsWith('/auth') && req.method === 'GET')
        return ++gets === 1 ? [404, {}] : [200, { base_url: baseUrl }];
      if (path.endsWith('/auth') && req.method === 'POST')
        return [400, { message: 'Auth already enabled for this branch' }];
      if (path.endsWith('/auth/domains') && req.method === 'GET') return [200, { domains: [] }];
      return [200, {}];
    });
    const result = await runNode(script, ['--branch', 'br-dev-1'], envFor(api));
    api.close();
    assert.equal(result.code, 0, result.all);
    assert.match(result.stdout, /already enabled/);
  });

  it('--preview only enables Auth, trusts the origin and writes base_url to GITHUB_OUTPUT', async () => {
    const { api, state } = await start();
    state.auth['br-pr-7'] = {
      info: { base_url: `${baseUrl}/br-pr-7` },
      domains: [],
      providers: [],
      patches: {},
    };
    const outputFile = join(mkdtempSync(join(tmpdir(), 'neon-auth-')), 'output');
    writeFileSync(outputFile, '');
    const result = await runNode(
      script,
      ['--preview', '--branch', 'br-pr-7', '--web-origin', 'https://pr-7.stamina-web.pages.dev'],
      {
        NEON_API_KEY: apiKey,
        NEON_PROJECT_ID: 'proj-1',
        NEON_API_BASE: `${api.url}/api/v2`,
        GITHUB_OUTPUT: outputFile,
      },
    );
    api.close();
    assert.equal(result.code, 0, result.all);
    assert.equal(readFileSync(outputFile, 'utf-8'), `base_url=${baseUrl}/br-pr-7\n`);
    assert.deepEqual(
      sent(api, 'POST', '/auth/domains').map((r) => r.body.domain),
      ['https://pr-7.stamina-web.pages.dev'],
    );
    assert.equal(
      api.requests.filter((r) => r.method === 'PATCH').length,
      0,
      'inherited settings are untouched',
    );
    noSecrets(result);
  });

  it('rejects bad arguments and configuration before sending anything', async () => {
    const api = await mock(() => [500, {}]);
    const env = envFor(api);
    const bad = [
      [['--bogus'], env],
      [['--branch'], env],
      [['--preview', '--branch', 'br-pr-7'], env],
      [['--branch', 'main'], env], // production needs a web origin
      [['--branch', 'main', '--web-origin', 'http://stamina-web.pages.dev'], env],
      [['--branch', 'main', '--web-origin', 'https://stamina-web.pages.dev/app'], env],
      [['--branch', 'main', '--web-origin', 'https://*.pages.dev'], env],
      [['--dry-run'], { ...env, SENDER_EMAIL: 'nope' }],
      [[], { ...env, BREVO_SMTP_KEY: '' }],
      [[], { ...env, GOOGLE_OAUTH_CLIENT_ID: 'only-the-id' }],
    ];
    for (const [args, e] of bad) {
      const result = await runNode(script, args, e);
      assert.equal(result.code, 2, `${args.join(' ')}: ${result.all}`);
    }
    api.close();
    assert.equal(api.requests.length, 0);
  });

  it('fails clearly when the branch does not exist or Neon rejects the key', async () => {
    const { api } = await start();
    const missing = await runNode(
      script,
      ['--branch', 'nope', '--web-origin', 'https://a.example.eu'],
      envFor(api),
    );
    assert.equal(missing.code, 1);
    assert.match(
      missing.stderr,
      /no branch named "nope" in the project \(found: dev, main, preview\/pr-7\)/,
    );
    api.close();
    const rejected = await mock(() => [401, { code: 'UNAUTHORIZED', message: 'bad key' }]);
    const denied = await runNode(script, [], envFor(rejected));
    rejected.close();
    assert.equal(denied.code, 1);
    assert.match(denied.stderr, /listing branches failed: HTTP 401/);
    noSecrets(denied);
  });
});

describe('workers-deploy.mjs', () => {
  const script = join(root, 'scripts/workers-deploy.mjs');
  const fakeBin = join(root, 'scripts/ops/test/fake-bin');
  const authUrl = 'https://ep-test.neonauth.eu-central-1.aws.neon.tech/neondb/auth';
  const secretsUnderTest = {
    token: 'cf-secret-token-789',
    database: 'postgres://user:db-secret@host/db',
    sentry: 'https://sentry-secret@o1.ingest.de.sentry.io/2',
    // base64 of 32 bytes (0..31), the shape the API requires
    encryptionKey: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=',
  };
  const baseEnv = {
    CLOUDFLARE_API_TOKEN: secretsUnderTest.token,
    CLOUDFLARE_ACCOUNT_ID: 'acc123',
    DATABASE_URL: secretsUnderTest.database,
    SCREENING_ENCRYPTION_KEY: secretsUnderTest.encryptionKey,
    CORS_ORIGINS: 'https://stamina-web.pages.dev',
    NEON_AUTH_BASE_URL: authUrl,
    PR_NUMBER: '7',
    GIT_SHA: 'abcdef1234567890',
  };
  const handler =
    (config = {}) =>
    (req, url) => {
      if (url.pathname === '/accounts/acc123/workers/subdomain') {
        if (config.noSubdomain) return [404, { success: false, errors: [{ code: 10007 }] }];
        return [200, { success: true, result: { subdomain: 'vang' } }];
      }
      if (url.pathname === '/health') return [config.unhealthy ? 503 : 200, { ok: true }];
      if (
        req.method === 'DELETE' &&
        url.pathname === '/accounts/acc123/workers/scripts/stamina-api-pr-7'
      ) {
        if (config.deleteStatus)
          return [config.deleteStatus, { success: false, errors: [{ code: 10000 }] }];
        return [200, { success: true, result: { id: 'deleted' } }];
      }
      return [404, {}];
    };

  /** Runs the script with the stub wrangler on PATH; returns the result plus the stub's call log. */
  async function runWith(args, extra = {}, config = {}) {
    const api = await mock(handler(config));
    const dir = mkdtempSync(join(tmpdir(), 'workers-deploy-'));
    const log = join(dir, 'wrangler.log');
    writeFileSync(log, '');
    const githubOutput = join(dir, 'github-output');
    writeFileSync(githubOutput, '');
    const result = await runNode(script, args, {
      ...baseEnv,
      PATH: `${fakeBin}:${process.env.PATH}`,
      FAKE_WRANGLER_LOG: log,
      GITHUB_OUTPUT: githubOutput,
      CLOUDFLARE_API_BASE: api.url,
      HEALTH_CHECK_ORIGIN: api.url,
      HEALTH_RETRY_MS: '1',
      ...extra,
    });
    api.close();
    const calls = readFileSync(log, 'utf-8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    return { ...result, api, calls, githubOutput: readFileSync(githubOutput, 'utf-8') };
  }

  const noSecrets = (result) => {
    for (const secret of Object.values(secretsUnderTest)) {
      assert.ok(!result.all.includes(secret), `leaked ${secret}`);
    }
  };

  it('preview deploys stamina-api-pr-<N>: vars on the command line, secrets only in the temp file', async () => {
    const result = await runWith(['preview'], { SENTRY_DSN: secretsUnderTest.sentry });
    assert.equal(result.code, 0, result.all);
    const [deploy, bulk] = result.calls;
    assert.deepEqual(deploy.argv.slice(0, 3), ['deploy', '--name', 'stamina-api-pr-7']);
    assert.deepEqual(
      deploy.argv.filter((_, i) => deploy.argv[i - 1] === '--var'),
      [
        'CORS_ORIGINS:https://stamina-web.pages.dev',
        `NEON_AUTH_BASE_URL:${authUrl}`,
        'SENTRY_ENVIRONMENT:preview',
      ],
    );
    assert.ok(!deploy.argv.includes('--triggers'), 'a preview Worker gets no cron trigger');
    assert.equal(bulk.argv[0], 'secret');
    assert.equal(bulk.argv[1], 'bulk');
    assert.deepEqual(bulk.argv.slice(3), ['--name', 'stamina-api-pr-7']);
    assert.deepEqual(bulk.secrets, {
      DATABASE_URL: secretsUnderTest.database,
      SCREENING_ENCRYPTION_KEY: secretsUnderTest.encryptionKey,
      SENTRY_DSN: secretsUnderTest.sentry,
    });
    for (const call of result.calls) {
      const argv = call.argv.join(' ');
      assert.ok(
        !argv.includes('db-secret') &&
          !argv.includes('sentry-secret') &&
          !argv.includes(secretsUnderTest.encryptionKey),
        'secret in argv',
      );
    }
    assert.ok(!existsSync(bulk.argv[2]), 'the secrets file must be deleted');
    noSecrets(result);
    assert.ok(result.api.requests.some((r) => r.path === '/health'));
    assert.equal(
      result.githubOutput,
      'url=https://stamina-api-pr-7.vang.workers.dev\nversion=11111111-2222-3333-4444-555555555555\n',
    );
  });

  it('production deploys stamina-api and leaves SENTRY_DSN out when unset', async () => {
    const result = await runWith(['production'], { PR_NUMBER: '', RELEASE_TAG: 'v1.2.3' });
    assert.equal(result.code, 0, result.all);
    const [deploy, bulk] = result.calls;
    assert.deepEqual(deploy.argv.slice(0, 3), ['deploy', '--name', 'stamina-api']);
    assert.ok(deploy.argv.includes('SENTRY_ENVIRONMENT:production'));
    const trigger = deploy.argv.indexOf('--triggers');
    assert.ok(trigger > 0, 'production attaches the reminder cron trigger');
    assert.equal(deploy.argv[trigger + 1], '*/15 * * * *');
    assert.equal(deploy.argv.filter((arg) => arg === '--triggers').length, 1);
    assert.ok(
      trigger < deploy.argv.indexOf('--message'),
      'the trigger is a deploy flag, not part of the message',
    );
    assert.deepEqual(Object.keys(bulk.secrets), ['DATABASE_URL', 'SCREENING_ENCRYPTION_KEY']);
    assert.match(result.githubOutput, /^url=https:\/\/stamina-api\.vang\.workers\.dev\n/);
    noSecrets(result);
  });

  for (const mode of ['preview', 'production']) {
    it(`${mode} --dry-run redacts every value and sends nothing`, async () => {
      const result = await runWith([mode, '--dry-run'], { SENTRY_DSN: secretsUnderTest.sentry });
      assert.equal(result.code, 0, result.all);
      assert.equal(result.calls.length, 0, 'wrangler must not run');
      assert.equal(result.api.requests.length, 0, 'no HTTP request');
      assert.equal(result.githubOutput, '');
      if (mode === 'production') {
        assert.match(result.stdout, /--triggers "\*\/15 \* \* \* \*"/);
      } else {
        assert.ok(
          !result.stdout.includes('--triggers'),
          'a preview is planned without a cron trigger',
        );
      }
      assert.match(result.stdout, /DATABASE_URL, SCREENING_ENCRYPTION_KEY, SENTRY_DSN/);
      for (const value of [authUrl, 'stamina-web.pages.dev']) {
        assert.ok(!result.all.includes(value), `leaked ${value}`);
      }
      noSecrets(result);
    });
  }

  it('refuses to deploy without NEON_AUTH_BASE_URL, DATABASE_URL or SCREENING_ENCRYPTION_KEY', async () => {
    for (const name of ['NEON_AUTH_BASE_URL', 'DATABASE_URL', 'SCREENING_ENCRYPTION_KEY']) {
      const result = await runWith(['production', '--dry-run'], { [name]: '' });
      assert.notEqual(result.code, 0);
      assert.match(result.stderr, new RegExp(`${name} is required`));
    }
  });

  it('refuses an encryption key that is not base64 of 32 bytes, without printing it', async () => {
    for (const key of [
      'short-key-value',
      'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8',
      `${secretsUnderTest.encryptionKey}A`,
    ]) {
      const result = await runWith(['production', '--dry-run'], { SCREENING_ENCRYPTION_KEY: key });
      assert.notEqual(result.code, 0);
      assert.match(result.stderr, /SCREENING_ENCRYPTION_KEY must be base64 of exactly 32 bytes/);
      assert.ok(!result.all.includes(key), 'the key must not be printed');
    }
  });

  it('explains a token without Workers Scripts Edit and sends no secrets', async () => {
    const result = await runWith(['preview'], { FAKE_WRANGLER_FAIL: 'deploy-denied' });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /Workers Scripts > Edit/);
    assert.equal(result.calls.length, 1, 'secret bulk must not run after a failed deploy');
    noSecrets(result);
  });

  it('explains a missing workers.dev subdomain before deploying anything', async () => {
    const result = await runWith(['preview'], {}, { noSubdomain: true });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /no workers\.dev subdomain/);
    assert.equal(result.calls.length, 0);
  });

  it('fails when /health never answers 200', async () => {
    const result = await runWith(['production'], {}, { unhealthy: true });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /never became healthy; last: 503/);
    assert.equal(result.githubOutput, '');
    noSecrets(result);
  });

  it('delete removes the preview Worker through the API, tolerates "not found" and still fails on other errors', async () => {
    const ok = await runWith(['delete']);
    assert.equal(ok.code, 0, ok.all);
    assert.equal(ok.calls.length, 0, 'wrangler is not involved');
    const sent = ok.api.requests.filter((r) => r.method === 'DELETE');
    assert.deepEqual(
      sent.map((r) => r.path),
      ['/accounts/acc123/workers/scripts/stamina-api-pr-7?force=true'],
    );
    assert.equal(sent[0].headers.authorization, `Bearer ${secretsUnderTest.token}`);
    const missing = await runWith(['delete'], {}, { deleteStatus: 404 });
    assert.equal(missing.code, 0, missing.all);
    assert.match(missing.stdout, /does not exist; nothing to delete/);
    const denied = await runWith(['delete'], {}, { deleteStatus: 403 });
    assert.equal(denied.code, 1);
    assert.match(denied.stderr, /Workers Scripts > Edit/);
    noSecrets(denied);
    const dry = await runWith(['delete', '--dry-run']);
    assert.equal(dry.api.requests.length, 0);
  });

  it('delete needs a numeric PR_NUMBER, so it can never target production', async () => {
    for (const pr of ['', 'x', '7; stamina-api']) {
      const result = await runWith(['delete'], { PR_NUMBER: pr });
      assert.notEqual(result.code, 0);
      assert.equal(result.calls.length, 0);
    }
  });

  it('rollback runs wrangler rollback on stamina-api, checks /health and writes outputs', async () => {
    const result = await runWith(['rollback', 'aaaaaaaa-1111-2222-3333-444444444444']);
    assert.equal(result.code, 0, result.all);
    const [call] = result.calls;
    assert.deepEqual(call.argv.slice(0, 4), [
      'rollback',
      'aaaaaaaa-1111-2222-3333-444444444444',
      '--name',
      'stamina-api',
    ]);
    assert.ok(call.argv.includes('--message'), 'non-interactive rollback needs --message');
    assert.match(result.githubOutput, /^url=https:\/\/stamina-api\.vang\.workers\.dev\n/);
    const dry = await runWith(['rollback', '--dry-run']);
    assert.equal(dry.calls.length, 0);
  });

  it('rejects an unknown mode', async () => {
    const result = await runWith(['promote']);
    assert.equal(result.code, 2);
  });
});

describe('vapid-keys.mjs', () => {
  const script = join(root, 'scripts/ops/vapid-keys.mjs');
  const keysOf = (stdout) =>
    Object.fromEntries(
      stdout
        .trim()
        .split('\n')
        .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
    );
  const ecdsa = { name: 'ECDSA', namedCurve: 'P-256' };
  const sha256 = { name: 'ECDSA', hash: 'SHA-256' };

  it('prints a public and a private key in the format the API reads, and they belong together', async () => {
    const result = await runNode(script, []);
    assert.equal(result.code, 0, result.all);
    assert.equal(result.stdout.trim().split('\n').length, 2, 'stdout is exactly the two keys');
    const keys = keysOf(result.stdout);
    assert.deepEqual(Object.keys(keys), ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY']);
    for (const key of Object.values(keys)) assert.match(key, /^[A-Za-z0-9_-]+$/);
    const point = Buffer.from(keys.VAPID_PUBLIC_KEY, 'base64url');
    assert.equal(point.length, 65);
    assert.equal(point[0], 0x04, 'an uncompressed point');
    assert.equal(Buffer.from(keys.VAPID_PRIVATE_KEY, 'base64url').length, 32);

    // A signature made with the private key verifies with the public key: one pair, not two keys.
    const signing = await crypto.subtle.importKey(
      'jwk',
      {
        kty: 'EC',
        crv: 'P-256',
        d: keys.VAPID_PRIVATE_KEY,
        x: point.subarray(1, 33).toString('base64url'),
        y: point.subarray(33).toString('base64url'),
      },
      ecdsa,
      false,
      ['sign'],
    );
    const verifying = await crypto.subtle.importKey('raw', point, ecdsa, false, ['verify']);
    const data = Buffer.from('stamina');
    const signature = await crypto.subtle.sign(sha256, signing, data);
    assert.equal(await crypto.subtle.verify(sha256, verifying, signature, data), true);
  });

  it('makes a new pair each run, writes nothing to disk and keeps the private key off stderr', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'vapid-keys-'));
    const run = () =>
      new Promise((resolve) => {
        execFile(
          'node',
          [script],
          { cwd, env: { PATH: process.env.PATH, HOME: cwd } },
          (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }),
        );
      });

    const first = await run();
    const second = await run();

    assert.equal(first.code, 0);
    assert.equal(second.code, 0);
    assert.notEqual(first.stdout, second.stdout);
    assert.deepEqual(readdirSync(cwd), [], 'nothing is written to the working directory');
    assert.ok(!first.stderr.includes(keysOf(first.stdout).VAPID_PRIVATE_KEY));
    assert.match(first.stderr, /wrangler secret put VAPID_PRIVATE_KEY --name stamina-api/);
  });
});

describe('infra/bootstrap.sh', () => {
  const token = 'cf-secret-token-000';
  const handler = (req, url, body, state) => {
    const path = '/accounts/acc123/r2/buckets';
    if (req.method === 'GET' && url.pathname === `${path}/stamina-tfstate`) {
      return state.created
        ? [200, { success: true }]
        : [404, { success: false, errors: [{ code: 10006 }] }];
    }
    if (req.method === 'POST' && url.pathname === path) {
      state.created = true;
      return [200, { success: true }];
    }
    return [500, {}];
  };

  it('creates the state bucket in the EU jurisdiction once', async () => {
    const api = await mock(handler);
    const env = {
      TOFU_CLOUDFLARE_API_TOKEN: token,
      CLOUDFLARE_ACCOUNT_ID: 'acc123',
      CLOUDFLARE_API_BASE: api.url,
    };
    const first = await run('infra/bootstrap.sh', [], env);
    const second = await run('infra/bootstrap.sh', [], env);
    api.close();
    assert.equal(first.code, 0, first.all);
    assert.match(first.stdout, /created bucket stamina-tfstate in the eu jurisdiction/);
    assert.equal(second.code, 0, second.all);
    assert.match(second.stdout, /already exists/);
    assert.equal(api.count('POST'), 1);
    const post = api.requests.find((r) => r.method === 'POST');
    assert.deepEqual(post.body, { name: 'stamina-tfstate' });
    for (const r of api.requests) {
      assert.equal(r.headers['cf-r2-jurisdiction'], 'eu');
      assert.equal(r.headers.authorization, `Bearer ${token}`);
    }
    assert.ok(!first.all.includes(token) && !second.all.includes(token));
  });

  it('fails when the API answers with an error', async () => {
    const api = await mock(() => [403, { success: false }]);
    const result = await run('infra/bootstrap.sh', [], {
      TOFU_CLOUDFLARE_API_TOKEN: token,
      CLOUDFLARE_ACCOUNT_ID: 'acc123',
      CLOUDFLARE_API_BASE: api.url,
    });
    api.close();
    assert.equal(result.code, 1);
    assert.match(result.stderr, /HTTP 403/);
  });
});

describe('infra/tofu.sh', () => {
  it('names every missing variable and refuses to run', async () => {
    const result = await run('infra/tofu.sh', ['production', 'version'], {});
    assert.equal(result.code, 1);
    assert.match(
      result.stderr,
      /missing environment variables: TOFU_CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID/,
    );
  });

  it('rejects an unknown environment and missing arguments', async () => {
    assert.equal((await run('infra/tofu.sh', ['nowhere', 'plan'], {})).code, 2);
    assert.equal((await run('infra/tofu.sh', ['production'], {})).code, 2);
  });
});

describe('digest-render.mjs', async () => {
  const script = join(root, 'scripts/ops/digest-render.mjs');
  const { renderDigest, BACKUP_MAX_AGE_HOURS, RESTORE_TEST_MAX_AGE_DAYS } = await import(script);
  const generatedAt = '2026-11-09T06:15:00Z';
  const HOUR = 3_600_000;
  const before = (ms) => new Date(Date.parse(generatedAt) - ms).toISOString();
  const run = (ms, overrides = {}) => ({
    conclusion: 'success',
    status: 'completed',
    createdAt: before(ms),
    url: 'https://github.com/vang/stamina/actions/runs/1',
    ...overrides,
  });
  const beta = {
    signups_24h: 2,
    signups_total: 31,
    checkins_24h: 14,
    active_people_7d: 12,
    ai_cost_usd: 1.756,
    activation_eligible_people: 8,
    activation_pct: 62.5,
    w1_eligible_people: 5,
    w1_retention_pct: 40,
    w4_eligible_people: 0,
    w4_retention_pct: null,
    adherence_user_weeks: 9,
    adherence_pct: 55.55555555555556,
    checkin_person_days: 310,
    checkin_rate_pct: 16.129,
    adaptation_shown: 4,
    adaptation_acceptance_pct: 50,
    meal_suggested_slots: 6,
    meal_log_rate_pct: null,
    would_pay_yes: 3,
    would_pay_answers: 6,
    nps: -33,
    nps_answers: 6,
  };
  const render = (overrides = {}) =>
    renderDigest({
      generatedAt,
      beta,
      backup: run(4 * HOUR),
      restoreTest: run(20 * 24 * HOUR),
      ...overrides,
    });

  it('prints percentages with one decimal, cost in US dollars with two, NPS whole and n/a for null', () => {
    const { text } = render();
    assert.match(text, /Activation: 62\.5 % \(8 people\)/);
    assert.match(text, /Week-1 retention: 40\.0 % \(5 people\)/);
    assert.match(text, /Week-4 retention: n\/a \(0 people\)/);
    assert.match(text, /Adherence: 55\.6 % \(9 user-weeks\)/);
    assert.match(text, /Check-in rate: 16\.1 % \(310 person-days\)/);
    assert.match(text, /Adaptation acceptance: 50\.0 % \(4 shown\)/);
    assert.match(text, /Meal Log rate: n\/a \(6 slots\)/);
    assert.match(text, /Would pay: 3 yes of 6 answers/);
    assert.match(text, /NPS: -33 \(6 answers\)/);
    assert.match(text, /AI cost to date: \$1\.76/);
    assert.match(text, /Sign-ups: 2 \(31 in total\)/);
    assert.match(text, /Check-ins: 14/);
    assert.match(text, /Active people, last 7 days: 12/);
  });

  it('prints n/a for every metric of an empty beta', () => {
    const empty = Object.fromEntries(
      Object.keys(beta).map((key) => [key, key.endsWith('pct') || key === 'nps' ? null : 0]),
    );
    const { text } = render({ beta: empty });
    assert.equal((text.match(/n\/a/g) ?? []).length, 8);
    assert.match(text, /AI cost to date: \$0\.00/);
    assert.match(text, /Would pay: 0 yes of 0 answers/);
  });

  it('has a plain subject and no ATTENTION when backup and restore test are fine', () => {
    const { subject, text } = render();
    assert.equal(subject, 'Stamina beta digest 2026-11-09');
    assert.ok(!/ATTENTION/.test(text));
    assert.match(text, /Backup: success, 2026-11-09 02:15 UTC/);
    assert.match(text, /Restore test: success, 2026-10-20 06:15 UTC/);
  });

  it('reports a workflow that never ran as not run yet, without ATTENTION', () => {
    const { subject, text } = render({ backup: null, restoreTest: null });
    assert.equal(subject, 'Stamina beta digest 2026-11-09');
    assert.match(text, /- Backup: not run yet/);
    assert.match(text, /- Restore test: not run yet/);
    assert.ok(!/ATTENTION/.test(text));
  });

  it('flags a failed backup in the subject and the body', () => {
    const { subject, text } = render({ backup: run(4 * HOUR, { conclusion: 'failure' }) });
    assert.equal(subject, 'ATTENTION Stamina beta digest 2026-11-09: Backup failed');
    assert.match(
      text,
      /^ATTENTION\n- Backup failed \(failure\): https:\/\/github\.com\/vang\/stamina\/actions\/runs\/1$/m,
    );
    assert.match(text, /- ATTENTION Backup: failure, /);
    assert.match(text, /- Restore test: success/);
  });

  it(`flags a backup older than ${BACKUP_MAX_AGE_HOURS} hours, not one of exactly that age`, () => {
    const exact = render({ backup: run(BACKUP_MAX_AGE_HOURS * HOUR) });
    assert.ok(!/ATTENTION/.test(exact.subject));
    const stale = render({ backup: run(BACKUP_MAX_AGE_HOURS * HOUR + 60_000) });
    assert.equal(stale.subject, 'ATTENTION Stamina beta digest 2026-11-09: Backup too old');
    assert.match(stale.text, /Backup too old: last run 2026-11-07 18:14 UTC/);
  });

  it(`flags a restore test older than ${RESTORE_TEST_MAX_AGE_DAYS} days, not one of exactly that age`, () => {
    const day = 24 * HOUR;
    assert.ok(
      !/ATTENTION/.test(render({ restoreTest: run(RESTORE_TEST_MAX_AGE_DAYS * day) }).subject),
    );
    const stale = render({ restoreTest: run(RESTORE_TEST_MAX_AGE_DAYS * day + 60_000) });
    assert.equal(stale.subject, 'ATTENTION Stamina beta digest 2026-11-09: Restore test too old');
  });

  it('flags a failed restore test and lists every problem in the subject', () => {
    const { subject, text } = render({
      backup: run(50 * HOUR, { conclusion: 'cancelled' }),
      restoreTest: run(5 * 24 * HOUR, { conclusion: 'failure' }),
    });
    assert.equal(
      subject,
      'ATTENTION Stamina beta digest 2026-11-09: Backup failed, Backup too old, Restore test failed',
    );
    assert.match(text, /- ATTENTION Restore test: failure, /);
  });

  it('does not flag a run that is still going', () => {
    const { subject, text } = render({
      backup: { status: 'in_progress', conclusion: '', createdAt: before(HOUR), url: 'u' },
    });
    assert.equal(subject, 'Stamina beta digest 2026-11-09');
    assert.match(text, /- Backup: in_progress since 2026-11-09 05:15 UTC/);
  });

  it('reads the document on stdin and writes subject and text as JSON', async () => {
    const result = await execWithInput(
      'node',
      script,
      [],
      {},
      JSON.stringify({ generatedAt, beta, backup: null, restoreTest: null }),
    );
    assert.equal(result.code, 0, result.all);
    const out = JSON.parse(result.stdout);
    assert.equal(out.subject, 'Stamina beta digest 2026-11-09');
    assert.match(out.text, /Activation: 62\.5 %/);
  });

  it('rejects a document without a timestamp', () => {
    assert.throws(
      () => renderDigest({ generatedAt: 'x', beta, backup: null, restoreTest: null }),
      /generatedAt/,
    );
  });
});

describe('digest-collect.sh', () => {
  const betaRow = { signups_24h: 1, signups_total: 4, nps: null };
  const stubs = mkdtempSync(join(tmpdir(), 'digest-stubs-'));
  const stub = (name, body) => {
    writeFileSync(join(stubs, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(stubs, name), 0o755);
  };
  // psql prints $FAKE_PSQL_OUT and records the read-only setting; gh answers per workflow file.
  stub(
    'psql',
    'printf "%s" "$PGOPTIONS" > "$FAKE_LOG_DIR/pgoptions"\nprintf "%s\\n" "$FAKE_PSQL_OUT"',
  );
  stub(
    'gh',
    `case "$3 $4" in
  "--workflow backup.yml") printf "%s" "$FAKE_GH_BACKUP" ;;
  "--workflow restore-test.yml") printf "%s" "$FAKE_GH_RESTORE" ;;
  *) echo "unexpected gh args: $*" >&2; exit 9 ;;
esac`,
  );
  const collect = async (env = {}) => {
    const logs = mkdtempSync(join(tmpdir(), 'digest-logs-'));
    const result = await run('scripts/ops/digest-collect.sh', [], {
      PATH: `${stubs}:${process.env.PATH}`,
      PROD_DATABASE_URL: 'postgres://owner:secret@db.example/stamina',
      FAKE_LOG_DIR: logs,
      FAKE_PSQL_OUT: JSON.stringify(betaRow),
      FAKE_GH_BACKUP: '[]',
      FAKE_GH_RESTORE: '[]',
      ...env,
    });
    return { ...result, logs };
  };
  const ok = {
    conclusion: 'success',
    status: 'completed',
    createdAt: '2026-11-09T02:31:00Z',
    url: 'https://github.com/vang/stamina/actions/runs/7',
  };

  it('prints one document with the digest row and null for workflows that never ran', async () => {
    const result = await collect();
    assert.equal(result.code, 0, result.all);
    const doc = JSON.parse(result.stdout);
    assert.deepEqual(doc.beta, betaRow);
    assert.equal(doc.backup, null);
    assert.equal(doc.restoreTest, null);
    assert.match(doc.generatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    assert.match(
      readFileSync(join(result.logs, 'pgoptions'), 'utf8'),
      /default_transaction_read_only=on/,
    );
  });

  it('reports the newest run that was not skipped, and only skipped runs as not run yet', async () => {
    const skipped = { ...ok, conclusion: 'skipped', createdAt: '2026-11-09T02:30:00Z' };
    const result = await collect({
      FAKE_GH_BACKUP: JSON.stringify([skipped, ok, { ...ok, conclusion: 'failure' }]),
      FAKE_GH_RESTORE: JSON.stringify([skipped, skipped]),
    });
    assert.equal(result.code, 0, result.all);
    const doc = JSON.parse(result.stdout);
    assert.deepEqual(doc.backup, ok);
    assert.equal(doc.restoreTest, null);
  });

  it('keeps a failed run as it is', async () => {
    const failed = { ...ok, conclusion: 'failure' };
    const result = await collect({ FAKE_GH_RESTORE: JSON.stringify([failed]) });
    assert.deepEqual(JSON.parse(result.stdout).restoreTest, failed);
  });

  it('fails without a database URL, without a digest row and when gh fails', async () => {
    assert.equal((await collect({ PROD_DATABASE_URL: '' })).code, 1);
    const empty = await collect({ FAKE_PSQL_OUT: '' });
    assert.equal(empty.code, 1);
    assert.match(empty.stderr, /beta_digest returned no row/);
    const noGh = await collect({ FAKE_GH_BACKUP: 'not json' });
    assert.notEqual(noGh.code, 0);
  });
});

describe('digest-send.sh', () => {
  const key = 'xkeysib-digest-secret-789';
  const email = { subject: 'Stamina beta digest 2026-11-09', text: 'Sign-ups: 2\n' };
  const envFor = (api) => ({
    BREVO_API_KEY: key,
    SENDER_EMAIL: 'hello@example.eu',
    DIGEST_EMAIL: 'vang@example.com',
    BREVO_API_BASE: `${api.url}/v3`,
  });
  const send = (api, input = JSON.stringify(email), env = {}) =>
    execWithInput(
      'bash',
      join(root, 'scripts/ops/digest-send.sh'),
      [],
      { ...envFor(api), ...env },
      input,
    );

  it('posts one plain-text email through the transactional API without printing the key', async () => {
    const api = await mock(() => [201, { messageId: '<1@brevo>' }]);
    const result = await send(api);
    api.close();
    assert.equal(result.code, 0, result.all);
    assert.equal(api.requests.length, 1);
    const [request] = api.requests;
    assert.equal(request.method, 'POST');
    assert.equal(request.path, '/v3/smtp/email');
    assert.equal(request.headers['api-key'], key);
    assert.deepEqual(request.body, {
      sender: { email: 'hello@example.eu', name: 'Stamina' },
      to: [{ email: 'vang@example.com' }],
      subject: email.subject,
      textContent: email.text,
    });
    assert.ok(!result.all.includes(key), 'the key must never be printed');
  });

  it('fails on an error answer and still never prints the key', async () => {
    const api = await mock(() => [401, { message: 'Key not found' }]);
    const result = await send(api);
    api.close();
    assert.equal(result.code, 1);
    assert.match(result.stderr, /HTTP 401/);
    assert.ok(!result.all.includes(key));
  });

  it('names a missing variable and sends nothing', async () => {
    for (const name of ['BREVO_API_KEY', 'SENDER_EMAIL', 'DIGEST_EMAIL']) {
      const api = await mock(() => [201, {}]);
      const result = await send(api, undefined, { [name]: '' });
      api.close();
      assert.equal(result.code, 1);
      assert.match(result.stderr, new RegExp(`${name} is required`));
      assert.equal(api.requests.length, 0);
    }
  });

  it('refuses input that is not a rendered digest', async () => {
    const api = await mock(() => [201, {}]);
    const result = await send(api, JSON.stringify({ subject: 'only a subject' }));
    api.close();
    assert.equal(result.code, 2);
    assert.equal(api.requests.length, 0);
  });
});

describe('digest.yml', () => {
  const workflow = readFileSync(join(root, '.github/workflows/digest.yml'), 'utf8');

  it('runs daily at 06:15 UTC or by hand, and skips scheduled runs without a recipient', () => {
    assert.match(workflow, /cron: '15 6 \* \* \*'/);
    assert.match(workflow, /workflow_dispatch:/);
    assert.match(workflow, /if: github\.event_name != 'schedule' \|\| vars\.DIGEST_EMAIL != ''/);
  });

  it('wires the secrets and variables the scripts read', () => {
    for (const wiring of [
      'PROD_DATABASE_URL: ${{ secrets.PROD_DATABASE_URL }}',
      'BREVO_API_KEY: ${{ secrets.BREVO_API_KEY }}',
      'SENDER_EMAIL: ${{ vars.SENDER_EMAIL }}',
      'DIGEST_EMAIL: ${{ vars.DIGEST_EMAIL }}',
      'GH_TOKEN: ${{ github.token }}',
      'actions: read',
    ]) {
      assert.ok(workflow.includes(wiring), wiring);
    }
  });

  it('runs only scripts that exist', () => {
    for (const [, script] of workflow.matchAll(/\.\/(scripts\/ops\/[\w.-]+)/g)) {
      assert.ok(existsSync(join(root, script)), script);
    }
  });
});
