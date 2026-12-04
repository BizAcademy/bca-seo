import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

import { filesUnder, hashFile, projectRoot, sourceHashes } from './plesk-inputs.mjs';

process.chdir(projectRoot);
const temp = path.join(projectRoot, 'generated-artifacts/plesk-build');
await rm(temp, { recursive: true, force: true });
await mkdir(temp, { recursive: true });

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: projectRoot, stdio: 'inherit', env: { ...process.env, ...env },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} a échoué.`);
}

run('pnpm', ['--filter', '@workspace/bca-seo', 'run', 'typecheck']);
run('pnpm', ['--filter', 'bca-seo-api', 'run', 'typecheck']);
run('pnpm', ['--filter', '@workspace/bca-seo', 'exec', 'expo', 'export', '--platform', 'web',
  '--output-dir', path.join(temp, 'public')], {
  NODE_ENV: 'production',
  EXPO_NO_DOTENV: '1',
  EXPO_PUBLIC_API_URL: 'https://bcaseo.bizconnectacademy.com/api',
});

// Metro + pnpm exports asset paths containing ".pnpm/.../node_modules".
// Flatten assets so Plesk/Nginx dot-directory rules cannot block fonts/images.
async function walk(directory, prefix = '') {
  const paths = [];
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.isDirectory()) paths.push(...await walk(path.join(directory, item.name), relative));
    else paths.push(relative);
  }
  return paths;
}
const webDir = path.join(temp, 'public');
const webAssets = (await walk(webDir)).filter((f) => f.startsWith('assets/'));
const replacements = [];
await mkdir(path.join(temp, 'flat-assets'));
for (const filename of webAssets) {
  const data = await readFile(path.join(webDir, filename));
  const digest = createHash('sha256').update(data).digest('hex').slice(0, 32);
  const flat = `${digest}${path.extname(filename)}`;
  await writeFile(path.join(temp, 'flat-assets', flat), data);
  replacements.push([filename, `assets/${flat}`]);
}
for (const filename of (await walk(webDir)).filter((f) => /\.(?:js|json|html|css)$/.test(f))) {
  const absolute = path.join(webDir, filename);
  let content = await readFile(absolute, 'utf8');
  for (const [before, after] of replacements) content = content.replaceAll(before, after);
  await writeFile(absolute, content);
}
await rm(path.join(webDir, 'assets'), { recursive: true, force: true });
await rename(path.join(temp, 'flat-assets'), path.join(webDir, 'assets'));

await build({
  entryPoints: ['artifacts/bca-seo/api/src/plesk.ts'],
  outfile: path.join(temp, 'server.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  minify: false,
  sourcemap: false,
  legalComments: 'linked',
  metafile: true,
}).then(async (result) => {
  // Only Node builtins may remain external: Plesk needs no node_modules.
  const external = Object.values(result.metafile.outputs)
    .flatMap((o) => o.imports).filter((i) => i.external && !i.path.startsWith('node:'));
  const { isBuiltin } = await import('node:module');
  const unsupported = external.filter((i) => !isBuiltin(i.path));
  if (unsupported.length) throw new Error(`Dépendances non incluses : ${JSON.stringify(unsupported)}`);
});
await readFile(path.join(temp, 'public/index.html')); // Export must be complete first.

// Replace only generated code. Never touch .env or uploads.
await rm('public', { recursive: true, force: true });
await rename(path.join(temp, 'public'), 'public');
await rm('plesk-release', { recursive: true, force: true });
await mkdir('plesk-release');
for (const filename of ['server.cjs', 'server.cjs.LEGAL.txt']) {
  try { await cp(path.join(temp, filename), path.join('plesk-release', filename)); }
  catch (error) { if (filename === 'server.cjs' || error.code !== 'ENOENT') throw error; }
}
const outputFiles = [...await filesUnder('public'), ...await filesUnder('plesk-release')].sort();
const outputs = Object.fromEntries(await Promise.all(outputFiles.map(async (f) => [f, await hashFile(f)])));
await writeFile('plesk-release/build.json', JSON.stringify({
  version: 1,
  builtAt: new Date().toISOString(),
  publicUrl: 'https://bcaseo.bizconnectacademy.com',
  apiUrl: 'https://bcaseo.bizconnectacademy.com/api',
  runtime: 'Node.js >=22; cible Plesk 26.13.1',
  inputs: await sourceHashes(),
  outputs,
}, null, 2) + '\n');
run('node', ['tools/check-plesk.mjs']);
console.info('Version Plesk prête. Inclure app.js, public/ et plesk-release/ dans le commit.');
