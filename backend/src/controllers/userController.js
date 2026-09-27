import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../config/db.js';

const userSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().max(254), password: z.string().min(10).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/), role: z.enum(['admin', 'developer', 'tester', 'reporter']) });

export async function listUsers(_req, res) {
  const { rows } = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY name');
  res.json({ users: rows });
}

export async function createUser(req, res) {
  const input = userSchema.parse(req.body);
  const hash = await bcrypt.hash(input.password, 12);
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
    [input.name, input.email.toLowerCase(), hash, input.role]
  );
  res.status(201).json({ user: rows[0] });
}

export async function getUser(req, res) {
  const { rows } = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  res.json({ user: rows[0] });
}

export async function listUserOptions(_req, res) {
  const { rows } = await pool.query('SELECT id, name, role FROM users ORDER BY name');
  res.json({ users: rows });
}

export async function updateUser(req, res) {
  const input = z.object({ name: z.string().trim().min(2).max(100).optional(), role: z.enum(['admin', 'developer', 'tester', 'reporter']).optional() }).refine((data) => Object.keys(data).length > 0).parse(req.body);
  const userId = Number(req.params.id);
  if (input.role && userId === Number(req.user.id) && input.role !== 'admin') return res.status(400).json({ error: 'You cannot remove your own admin access' });
  if (input.role !== undefined) {
    const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin'");
    const target = await pool.query('SELECT role FROM users WHERE id = $1', [userId]);
    if (!target.rowCount) return res.status(404).json({ error: 'User not found' });
    if (target.rows[0].role === 'admin' && input.role !== 'admin' && rows[0].count <= 1) return res.status(409).json({ error: 'The last admin cannot be demoted' });
  }
  const { rows } = await pool.query(
    'UPDATE users SET name = COALESCE($1, name), role = COALESCE($2, role), updated_at = NOW() WHERE id = $3 RETURNING id, name, email, role, created_at',
    [input.name ?? null, input.role ?? null, userId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  res.json({ user: rows[0] });
}

export async function deleteUser(req, res) {
  const userId = Number(req.params.id);
  if (userId === Number(req.user.id)) return res.status(400).json({ error: 'You cannot delete your own account' });
  const target = await pool.query('SELECT role FROM users WHERE id = $1', [userId]);
  if (!target.rowCount) return res.status(404).json({ error: 'User not found' });
  if (target.rows[0].role === 'admin') {
    const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin'");
    if (rows[0].count <= 1) return res.status(409).json({ error: 'The last admin cannot be deleted' });
  }
  const activity = await pool.query(
    'SELECT (SELECT COUNT(*) FROM bugs WHERE reporter_id = $1 OR assigned_to = $1) + (SELECT COUNT(*) FROM comments WHERE user_id = $1) + (SELECT COUNT(*) FROM bug_history WHERE user_id = $1) AS count',
    [userId]
  );
  if (Number(activity.rows[0].count) > 0) return res.status(409).json({ error: 'Users with issue or audit history cannot be deleted' });
  await pool.query('DELETE FROM users WHERE id = $1', [userId]);
  res.status(204).end();
}
