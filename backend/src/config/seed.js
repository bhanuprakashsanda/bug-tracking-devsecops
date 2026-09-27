import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const demoUsers = [
  ['Avery Admin', 'admin@bugtracker.local', process.env.DEMO_ADMIN_PASSWORD, 'admin'],
  ['Drew Developer', 'developer@bugtracker.local', process.env.DEMO_DEVELOPER_PASSWORD, 'developer'],
  ['Taylor Tester', 'tester@bugtracker.local', process.env.DEMO_TESTER_PASSWORD, 'tester'],
  ['Riley Reporter', 'reporter@bugtracker.local', process.env.DEMO_REPORTER_PASSWORD, 'reporter']
];

export async function seedDemoData() {
  if (demoUsers.some(([, , password]) => !password)) throw new Error('Configure all DEMO_*_PASSWORD values before seeding demo data');
  const ids = {};
  for (const [name, email, password, role] of demoUsers) {
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id',
      [name, email, hash, role]
    );
    ids[role] = rows[0].id;
  }
  const count = await pool.query('SELECT COUNT(*)::int AS count FROM bugs');
  if (count.rows[0].count === 0) {
    const examples = [
      ['Login button stays disabled after valid input', 'Users with a valid email and password cannot submit the login form in Firefox. The button remains disabled until a page refresh.', 'Authentication', 'high', 'major', 'in_progress', ids.reporter, ids.developer],
      ['Dashboard counts do not refresh after closing a bug', 'The dashboard summary still shows the previous open-bug total after an issue is closed.', 'Dashboard', 'medium', 'minor', 'testing', ids.reporter, ids.developer],
      ['Password reset link expires too early', 'The password reset link expires after five minutes, which is shorter than the documented thirty-minute window.', 'Account', 'critical', 'critical', 'open', ids.reporter, null]
    ];
    for (const [title, description, category, priority, severity, status, reporter, assignee] of examples) {
      const { rows } = await pool.query('INSERT INTO bugs (bug_number, title, description, category, priority, severity, status, reporter_id, assigned_to) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id', ['PENDING', title, description, category, priority, severity, status, reporter, assignee]);
      await pool.query('UPDATE bugs SET bug_number = $1 WHERE id = $2', [`BUG-${String(rows[0].id).padStart(5, '0')}`, rows[0].id]);
    }
  }
}
