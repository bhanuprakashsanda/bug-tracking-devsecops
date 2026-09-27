import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(here, '../../../database/migrations/001_initial.sql');
export async function migrate() {
  const schema = await readFile(schemaPath, 'utf8');
  await pool.query(schema);
}
