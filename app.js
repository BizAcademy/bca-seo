'use strict';

// Plesk / Passenger startup file. No install or compilation takes place here.
const fs = require('node:fs');
const path = require('node:path');

process.chdir(__dirname);
process.env.NODE_ENV ??= 'production';

for (const file of ['plesk-release/server.cjs', 'public/index.html', 'plesk-release/build.json']) {
  if (!fs.existsSync(path.join(__dirname, file))) {
    throw new Error(`Version précompilée incomplète : ${file}. Exécuter pnpm build:plesk avant le push, jamais sur Plesk.`);
  }
}

module.exports = require('./plesk-release/server.cjs').start();
