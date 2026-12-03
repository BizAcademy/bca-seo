import mysql, { type ResultSetHeader } from 'mysql2/promise';

import { config } from './config.js';

export const pool = mysql.createPool({
  ...config.db,
  charset: 'utf8mb4_unicode_ci',
  connectionLimit: 10,
  decimalNumbers: true,
  timezone: 'Z',
});

/** Exécute une requête SELECT et renvoie les lignes typées. */
export async function select<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function selectOne<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  const rows = await select<T>(sql, params);
  return rows[0];
}

/** Exécute une requête INSERT / UPDATE / DELETE. */
export async function exec(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [result] = await pool.query(sql, params);
  return result as ResultSetHeader;
}
