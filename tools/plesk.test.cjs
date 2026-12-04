'use strict';

const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { fork, spawnSync } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

let root, child, origin;
const repo = path.resolve(__dirname, '..');

before(async () => {
  // The copied application has no sources, compiler, pnpm or node_modules.
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'bca-plesk-'));
  for (const p of ['app.js', 'public', 'plesk-release']) {
    await fs.cp(path.join(repo, p), path.join(root, p), { recursive: true });
  }
  await fs.mkdir(path.join(root, 'uploads'));
  await fs.writeFile(path.join(root, 'uploads', 'keep.txt'), 'persistent upload');
  await fs.writeFile(path.join(root, '.env'), 'BCA_TEST_SENTINEL=private-config\n');
  const env = {
    PATH: process.env.PATH, NODE_ENV: 'production', PORT: '0',
    ...(process.env.LD_LIBRARY_PATH ? { LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH } : {}),
    JWT_SECRET: 'test-fixture-only-not-a-real-secret-1234567890',
    DB_USER: 'unused_test_user', DB_NAME: 'unused_test_database',
    DB_HOST: '127.0.0.1', DB_PORT: '9',
    PUBLIC_URL: 'https://bcaseo.bizconnectacademy.com',
    TRUST_PROXY: '1',
  };
  // Start from another cwd, just as a hosting process manager may do.
  child = fork('-e', [
    `const s = require(${JSON.stringify(path.join(root, 'app.js'))}); s.on('listening', () => process.send(s.address().port));`,
  ], { cwd: os.tmpdir(), env, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  let stderr = '';
  child.stderr.on('data', (b) => { stderr += b; });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Startup timeout: ${stderr}`)), 15_000);
    child.once('message', (value) => { clearTimeout(timer); resolve(value); });
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Startup failed (${code}): ${stderr}`)); });
  });
  origin = `http://127.0.0.1:${port}`;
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
  assert.equal(await fs.readFile(path.join(root, '.env'), 'utf8'), 'BCA_TEST_SENTINEL=private-config\n');
  assert.equal(await fs.readFile(path.join(root, 'uploads/keep.txt'), 'utf8'), 'persistent upload');
});

test('missing precompiled files fail explicitly instead of building on Plesk', async () => {
  const isolated = path.join(root, 'incomplete');
  await fs.mkdir(isolated);
  await fs.copyFile(path.join(root, 'app.js'), path.join(isolated, 'app.js'));
  const result = spawnSync(process.execPath, ['app.js'], { cwd: isolated, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Version précompilée incomplète/);
});
