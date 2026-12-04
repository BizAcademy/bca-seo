'use strict';

const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { fork, spawnSync } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

let root, child, origin;
let runtimeEnv;
const repo = path.resolve(__dirname, '..');
const fileConfiguration = [
  'BCA_TEST_SENTINEL=private-config',
  'JWT_SECRET=file-only-test-fixture-not-a-real-secret-1234567890',
  'DB_USER=file_only_test_user',
  'DB_NAME=file_only_test_database',
  '',
].join('\n');

before(async () => {
  // The copied application has no sources, compiler, pnpm or node_modules.
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'bca-plesk-'));
  for (const p of ['app.js', 'public', 'plesk-release']) {
    await fs.cp(path.join(repo, p), path.join(root, p), { recursive: true });
  }
  await fs.mkdir(path.join(root, 'uploads'));
  await fs.writeFile(path.join(root, 'uploads', 'keep.txt'), 'persistent upload');
  await fs.writeFile(path.join(root, '.env'), fileConfiguration);
  runtimeEnv = {
    PATH: process.env.PATH, NODE_ENV: 'production', PORT: '0',
    ...(process.env.LD_LIBRARY_PATH ? { LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH } : {}),
    JWT_SECRET: 'test-fixture-only-not-a-real-secret-1234567890',
    DB_USER: 'unused_test_user', DB_NAME: 'unused_test_database',
    DB_HOST: '127.0.0.1', DB_PORT: '9',
    PUBLIC_URL: 'https://bcaseo.bizconnectacademy.com',
    TRUST_PROXY: '1',
    DOTENV_CONFIG_PATH: path.join(root, '.env'),
  };
  // Start from another cwd, just as a hosting process manager may do.
  child = fork('-e', [
    `const s = require(${JSON.stringify(path.join(root, 'app.js'))}); s.on('listening', () => process.send({port: s.address().port, fileSetting: process.env.BCA_TEST_SENTINEL ?? null}));`,
  ], { cwd: os.tmpdir(), env: runtimeEnv, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  let stderr = '';
  child.stderr.on('data', (b) => { stderr += b; });
  const message = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Startup timeout: ${stderr}`)), 15_000);
    child.once('message', (value) => { clearTimeout(timer); resolve(value); });
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Startup failed (${code}): ${stderr}`)); });
  });
  assert.equal(message.fileSetting, null, 'The application must not load .env, even when DOTENV_CONFIG_PATH is set');
  origin = `http://127.0.0.1:${message.port}`;
});

after(async () => {
  if (child && child.exitCode === null) {
    const ended = new Promise((resolve) => child.once('exit', resolve));
    child.kill('SIGTERM');
    await ended;
  }
  if (root) await fs.rm(root, { recursive: true, force: true });
});

test('precompiled app starts without sources, pnpm or node_modules', async () => {
  await assert.rejects(fs.stat(path.join(root, 'node_modules')), { code: 'ENOENT' });
  const res = await fetch(`${origin}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('SPA routes, direct reloads and compiled chunks are served', async () => {
  for (const route of ['/', '/welcome', '/login', '/register', '/listing/edit', '/listing/example-id']) {
    const res = await fetch(`${origin}${route}`);
    assert.equal(res.status, 200, route);
    const html = await res.text();
    assert.match(html, /<div id="root">/);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
  }
  const html = await (await fetch(origin)).text();
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(scripts.length > 0);
  for (const script of scripts) {
    const res = await fetch(`${origin}${script}`);
    assert.equal(res.status, 200, script);
    assert.match(res.headers.get('content-type'), /javascript/);
  }
  const assets = await fs.readdir(path.join(root, 'public/assets'));
  const font = assets.find((p) => p.endsWith('.ttf'));
  assert.ok(font);
  assert.equal((await fetch(`${origin}/assets/${font}`)).status, 200);
});

test('API and uploaded file misses never return the SPA', async () => {
  for (const route of ['/api/does-not-exist', '/uploads/missing.png', '/_expo/missing.js']) {
    const res = await fetch(`${origin}${route}`);
    assert.equal(res.status, 404, route);
    assert.match(res.headers.get('content-type'), /json/);
  }
  assert.equal(await (await fetch(`${origin}/uploads/keep.txt`)).text(), 'persistent upload');
});

test('auth stays required; tests never connect to MariaDB', async () => {
  const res = await fetch(`${origin}/api/me`);
  assert.equal(res.status, 401);
  const admin = await fetch(`${origin}/api/admin/welcome/bienvenue/image`, { method: 'DELETE' });
  assert.equal(admin.status, 401);
});

test('configuration, sources and schema are not public', async () => {
  for (const route of ['/.env', '/app.js', '/package.json', '/plesk-release/server.cjs',
    '/api/db/schema.sql', '/artifacts/bca-seo/api/src/config.ts', '/assets/../.env']) {
    const res = await fetch(`${origin}${route}`);
    assert.ok(res.status === 404 || res.status === 401, route);
    assert.doesNotMatch(await res.text(), /private-config|test-fixture-only/);
  }
});

test('existing uploads and environment files remain untouched', async () => {
  assert.equal(await fs.readFile(path.join(root, '.env'), 'utf8'), fileConfiguration);
  assert.equal(await fs.readFile(path.join(root, 'uploads/keep.txt'), 'utf8'), 'persistent upload');
});

test('missing or empty server settings never fall back to .env', () => {
  for (const [name, value] of [
    ['JWT_SECRET', undefined], ['JWT_SECRET', ''],
    ['DB_USER', undefined], ['DB_NAME', undefined],
  ]) {
    const env = { ...runtimeEnv };
    if (value === undefined) delete env[name];
    else env[name] = value;
    const result = spawnSync(process.execPath, [path.join(root, 'app.js')], {
      cwd: os.tmpdir(), env, encoding: 'utf8', timeout: 10_000,
    });
    assert.equal(result.status, 1, `${name} must fail explicitly`);
    assert.match(result.stderr, new RegExp(`environnement serveur absente ou vide : ${name}`));
    const line = result.stderr.split('\n').find((s) => s.startsWith('[BCA_ENV_DIAGNOSTIC] '));
    assert.ok(line, 'A missing variable must include a value-free runtime diagnostic');
    const diagnostic = JSON.parse(line.slice('[BCA_ENV_DIAGNOSTIC] '.length));
    assert.equal(diagnostic.variables[name], value === '' ? 'vide' : 'absente');
    for (const configured of Object.values(env)) {
      if (typeof configured === 'string' && configured.length > 20) {
        assert.ok(!line.includes(configured), 'The diagnostic must never include environment values');
      }
    }
    assert.doesNotMatch(result.stderr, /file-only-test-fixture|test-fixture-only-not-a-real-secret/);
  }
});

test('runtime diagnostic reports hidden characters without accepting aliases or leaking values', () => {
  const env = {
    ...runtimeEnv,
    'DB_USER\u200b': 'private-alias-value-never-display-1234567890',
    'DB_USER ': 'another-private-alias-value-never-display',
    DB_PASSWORD: 'private-password-fixture-never-display-1234567890',
    DB_HOST: '',
    DB_PORT: '   ',
  };
  delete env.DB_USER;
  const result = spawnSync(process.execPath, [path.join(root, 'app.js')], {
    cwd: os.tmpdir(), env, encoding: 'utf8', timeout: 10_000,
  });
  assert.equal(result.status, 1, 'Similar variable names must not bypass strict validation');
  const line = result.stderr.split('\n').find((s) => s.startsWith('[BCA_ENV_DIAGNOSTIC] '));
  assert.ok(line);
  const diagnostic = JSON.parse(line.slice('[BCA_ENV_DIAGNOSTIC] '.length));
  assert.equal(diagnostic.variables.DB_USER, 'absente');
  assert.equal(diagnostic.variables.JWT_SECRET, 'presente');
  assert.equal(diagnostic.variables.DB_PASSWORD, 'presente');
  assert.equal(diagnostic.variables.DB_HOST, 'vide');
  assert.equal(diagnostic.variables.DB_PORT, 'espaces_uniquement');
  assert.deepEqual(diagnostic.noms_similaires.DB_USER, ['DB_USER\\u{200b}', 'DB_USER\\u{20}']);
  assert.doesNotMatch(result.stderr, /private-alias-value|private-password-fixture|another-private-alias-value/);
});

test('a short server signing key fails without exposing its value', () => {
  const result = spawnSync(process.execPath, [path.join(root, 'app.js')], {
    cwd: os.tmpdir(), env: { ...runtimeEnv, JWT_SECRET: 'short-test-fixture' },
    encoding: 'utf8', timeout: 10_000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JWT_SECRET doit contenir au moins 32 caractères/);
  assert.doesNotMatch(result.stderr, /short-test-fixture/);
});

test('missing precompiled files fail explicitly instead of building on Plesk', async () => {
  const isolated = path.join(root, 'incomplete');
  await fs.mkdir(isolated);
  await fs.copyFile(path.join(root, 'app.js'), path.join(isolated, 'app.js'));
  const result = spawnSync(process.execPath, ['app.js'], { cwd: isolated, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Version précompilée incomplète/);
});
