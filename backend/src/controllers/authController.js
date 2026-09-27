import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from '../config/db.js';

const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(128) });
const registerSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().max(254), password: z.string().min(10).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/) });

function makeToken(user) {
  return jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h', issuer: 'bug-tracker' });
}

export async function login(req, res) {
  const input = loginSchema.parse(req.body);
  const result = await pool.query('SELECT id, name, email, password_hash, role FROM users WHERE email = $1', [input.email.toLowerCase()]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(input.password, user.password_hash))) return res.status(401).json({ error: 'Email or password is incorrect' });
  delete user.password_hash;
  res.json({ token: makeToken(user), user });
}

export async function register(req, res) {
  const input = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const result = await pool.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'reporter') RETURNING id, name, email, role, created_at",
    [input.name, input.email.toLowerCase(), passwordHash]
  );
  const user = result.rows[0];
  res.status(201).json({ token: makeToken(user), user });
}

export async function currentUser(req, res) {
  res.json({ user: req.user });
}

export async function updateProfile(req, res) {
  const input = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    current_password: z.string().min(1).max(128).optional(),
    new_password: z.string().min(10).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/).optional()
  }).refine((value) => value.name || value.new_password, 'Provide a name or a new password');
  const values = input.parse(req.body);
  const current = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!current.rowCount) return res.status(404).json({ error: 'User not found' });
  if (values.new_password) {
    if (!values.current_password || !(await bcrypt.compare(values.current_password, current.rows[0].password_hash))) return res.status(400).json({ error: 'Current password is incorrect' });
  }
  const passwordHash = values.new_password ? await bcrypt.hash(values.new_password, 12) : null;
  const { rows } = await pool.query(
    'UPDATE users SET name = COALESCE($1, name), password_hash = COALESCE($2, password_hash), updated_at = NOW() WHERE id = $3 RETURNING id, name, email, role',
    [values.name ?? null, passwordHash, req.user.id]
  );
  const user = rows[0];
  res.json({ user, token: makeToken(user) });
}
