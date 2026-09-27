import { createApp } from './app.js';
import { pool } from './config/db.js';
import { migrate } from './config/migrate.js';
import { seedDemoData } from './config/seed.js';

const required = ['JWT_SECRET'];
for (const name of required) {
  if (!process.env[name]) throw new Error(`${name} must be configured`);
}
if (!process.env.DATABASE_URL && !process.env.PGHOST) throw new Error('DATABASE_URL or PGHOST/PGDATABASE/PGUSER must be configured');
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');

async function start() {
  let lastError;
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    try { await migrate(); lastError = undefined; break; }
    catch (error) { lastError = error; console.log(`Database unavailable (attempt ${attempt}/20)`); await new Promise((resolve) => setTimeout(resolve, 1500)); }
  }
  if (lastError) throw lastError;
  if (process.env.SEED_DEMO_DATA === 'true') await seedDemoData();
  const app = createApp();
  const server = app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log(`API listening on port ${process.env.PORT || 3000}`));
  const shutdown = () => server.close(async () => { await pool.end(); process.exit(0); });
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((error) => { console.error('Application startup failed', error); process.exit(1); });
