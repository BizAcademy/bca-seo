import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

export const projectRoot = path.resolve(import.meta.dirname, '..');
export const inputPaths = [
  'app.js', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml',
  'scripts/package.json',
  'tools/build-plesk.mjs', 'tools/check-plesk.mjs', 'tools/plesk-inputs.mjs',
  'artifacts/bca-seo/src', 'artifacts/bca-seo/assets',
  'artifacts/bca-seo/package.json', 'artifacts/bca-seo/app.json',
  'artifacts/bca-seo/metro.config.js',
  'artifacts/bca-seo/api/src', 'artifacts/bca-seo/api/db',
  'artifacts/bca-seo/api/package.json',
];

export async function filesUnder(relative) {
  const absolute = path.join(projectRoot, relative);
  if ((await stat(absolute)).isFile()) return [relative];
  const entries = await readdir(absolute, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isSymbolicLink()) throw new Error(`Lien symbolique non autorisé : ${relative}/${entry.name}`);
    files.push(...await filesUnder(`${relative}/${entry.name}`));
  }
  return files.sort();
}

export async function hashFile(relative) {
  return createHash('sha256').update(await readFile(path.join(projectRoot, relative))).digest('hex');
}

export async function sourceHashes() {
  const files = (await Promise.all(inputPaths.map(filesUnder))).flat().sort();
  return Object.fromEntries(await Promise.all(files.map(async (f) => [f, await hashFile(f)])));
}
