import { readFile } from 'node:fs/promises';
import { filesUnder, hashFile, projectRoot, sourceHashes } from './plesk-inputs.mjs';
import path from 'node:path';

process.chdir(projectRoot);
const manifest = JSON.parse(await readFile('plesk-release/build.json', 'utf8'));
const current = await sourceHashes();
const changed = Object.keys({ ...current, ...manifest.inputs })
  .filter((p) => current[p] !== manifest.inputs[p]);
if (changed.length) throw new Error(`Build périmé : ${changed.join(', ')}. Relancer pnpm build:plesk avant le push.`);
const outputFiles = [...await filesUnder('public'), ...await filesUnder('plesk-release')]
  .filter((p) => p !== 'plesk-release/build.json').sort();
const expected = Object.keys(manifest.outputs).sort();
if (JSON.stringify(outputFiles) !== JSON.stringify(expected)) throw new Error('Fichiers de livraison ajoutés/supprimés : reconstruire.');
for (const f of expected) {
  if (await hashFile(f) !== manifest.outputs[f]) throw new Error(`Fichier compilé modifié : ${f}. Reconstruire.`);
}
for (const f of outputFiles) {
  if (/(?:^|\/)(?:\.env[^/]*|node_modules|uploads)(?:\/|$)/.test(f) || /\.map$/.test(f)) {
    throw new Error(`Fichier interdit dans la livraison : ${f}`);
  }
}
console.info(`Version Plesk à jour : ${expected.length} fichiers vérifiés, aucun build requis sur le serveur.`);
