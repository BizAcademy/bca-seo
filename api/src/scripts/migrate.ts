import fs from 'node:fs/promises';
import path from 'node:path';

import mysql from 'mysql2/promise';

import { config } from '../config.js';

// Crée la base si besoin puis applique db/schema.sql (sans effacer les données existantes).
const connection = await mysql.createConnection({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  multipleStatements: true,
  charset: 'utf8mb4_unicode_ci',
});

try {
  const dbName = config.db.database.replace(/`/g, '');
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE \`${dbName}\``);
  const sql = await fs.readFile(path.resolve('db', 'schema.sql'), 'utf8');
  await connection.query(sql);
  console.log(`Base « ${dbName} » à jour.`);
} finally {
  await connection.end();
}
