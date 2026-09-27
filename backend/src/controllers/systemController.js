import { pool } from '../config/db.js';

export async function health(_req, res) {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
}

export async function systemInfo(_req, res) {
  const { rows } = await pool.query('SELECT current_database() AS database, version() AS postgres_version');
  res.json({ service: 'Bug Tracking API', environment: process.env.NODE_ENV || 'development', ...rows[0] });
}
