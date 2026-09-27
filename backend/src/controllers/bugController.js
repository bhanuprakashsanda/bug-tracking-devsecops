import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { canTransition, visibleBugFilter } from '../utils/workflow.js';

const bugSchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(10).max(10000),
  category: z.string().trim().min(2).max(80).default('General'),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  severity: z.enum(['minor', 'major', 'critical', 'blocker']),
  assigned_to: z.union([z.coerce.number().int().positive().safe(), z.null()]).optional()
});
const updateSchema = bugSchema.partial().refine((input) => Object.keys(input).length > 0, 'At least one field is required');
const commentSchema = z.object({ comment: z.string().trim().min(1).max(2000) });
const bugSelect = `SELECT b.id, b.bug_number, b.title, b.description, b.category, b.priority, b.severity, b.status, b.reporter_id, b.assigned_to, b.created_at, b.updated_at,
  r.name AS reporter_name, a.name AS assignee_name FROM bugs b JOIN users r ON r.id = b.reporter_id LEFT JOIN users a ON a.id = b.assigned_to`;

async function visibleBug(req, bugId) {
  const access = visibleBugFilter(req.user);
  const values = [bugId, ...access.values];
  const filter = access.clause ? `AND ${access.clause.replaceAll('$1', '$2')}` : '';
  const { rows } = await pool.query(`${bugSelect} WHERE b.id = $1 ${filter}`, values);
  return rows[0];
}

export async function listBugs(req, res) {
  const access = visibleBugFilter(req.user);
  const values = [...access.values];
  const clauses = access.clause ? [access.clause] : [];
  const filterSchemas = {
    status: z.enum(['open', 'assigned', 'in_progress', 'fixed', 'testing', 'closed', 'reopened']),
    priority: z.enum(['low', 'medium', 'high', 'critical']),
    severity: z.enum(['minor', 'major', 'critical', 'blocker']),
    assigned_to: z.coerce.number().int().positive().safe(),
    reporter_id: z.coerce.number().int().positive().safe()
  };
  for (const [field, column] of [['status', 'b.status'], ['priority', 'b.priority'], ['severity', 'b.severity'], ['assigned_to', 'b.assigned_to'], ['reporter_id', 'b.reporter_id']]) {
    const rawValue = req.query[field];
    if (rawValue !== undefined && rawValue !== '') {
      const parsed = filterSchemas[field].safeParse(rawValue);
      if (!parsed.success) return res.status(400).json({ error: `Invalid ${field} filter` });
      values.push(parsed.data);
      clauses.push(`${column} = $${values.length}`);
    }
  }
  if (req.query.q) {
    values.push(`%${String(req.query.q).slice(0, 120)}%`);
    clauses.push(`(b.bug_number ILIKE $${values.length} OR b.title ILIKE $${values.length} OR b.description ILIKE $${values.length})`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const count = await pool.query(`SELECT COUNT(*)::int AS total FROM bugs b ${where}`, values);
  values.push(limit, (page - 1) * limit);
  const { rows } = await pool.query(`${bugSelect} ${where} ORDER BY b.updated_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  res.json({ bugs: rows, pagination: { page, limit, total: count.rows[0].total } });
}

export async function getBug(req, res) {
  const bug = await visibleBug(req, req.params.id);
  if (!bug) return res.status(404).json({ error: 'Bug not found' });
  const [{ rows: comments }, { rows: history }] = await Promise.all([
    pool.query('SELECT c.id, c.comment, c.created_at, u.id AS user_id, u.name AS user_name, u.role FROM comments c JOIN users u ON u.id = c.user_id WHERE c.bug_id = $1 ORDER BY c.created_at', [bug.id]),
    pool.query('SELECT h.field, h.old_value, h.new_value, h.created_at, u.name AS user_name FROM bug_history h JOIN users u ON u.id = h.user_id WHERE h.bug_id = $1 ORDER BY h.created_at DESC LIMIT 100', [bug.id])
  ]);
  res.json({ bug, comments, history });
}

export async function createBug(req, res) {
  const input = bugSchema.parse(req.body);
  if (input.assigned_to && req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can assign bugs during creation' });
  if (input.assigned_to) {
    const assignee = await pool.query("SELECT id FROM users WHERE id = $1 AND role IN ('developer', 'admin')", [input.assigned_to]);
    if (!assignee.rowCount) return res.status(400).json({ error: 'Assignee must be a developer or admin' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO bugs (bug_number, title, description, category, priority, severity, status, reporter_id, assigned_to) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
      [`TMP-${randomBytes(8).toString('hex')}`, input.title, input.description, input.category, input.priority, input.severity, input.assigned_to ? 'assigned' : 'open', req.user.id, input.assigned_to || null]
    );
    const bug = rows[0];
    bug.bug_number = `BUG-${String(bug.id).padStart(5, '0')}`;
    await client.query('UPDATE bugs SET bug_number = $1 WHERE id = $2', [bug.bug_number, bug.id]);
    await client.query('COMMIT');
    res.status(201).json({ bug });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export async function updateBug(req, res) {
  const input = updateSchema.parse(req.body);
  const existing = await visibleBug(req, req.params.id);
  if (!existing) return res.status(404).json({ error: 'Bug not found' });
  if (req.user.role !== 'admin' && !(req.user.role === 'developer' && Number(existing.assigned_to) === Number(req.user.id))) return res.status(403).json({ error: 'Only admins or the assigned developer can edit bug details' });
  if (input.assigned_to !== undefined && req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can reassign bugs' });
  if (input.assigned_to) {
    const valid = await pool.query("SELECT id FROM users WHERE id = $1 AND role IN ('developer', 'admin')", [input.assigned_to]);
    if (!valid.rowCount) return res.status(400).json({ error: 'Assignee must be a developer or admin' });
  }
  const columns = { title: 'title', description: 'description', category: 'category', priority: 'priority', severity: 'severity', assigned_to: 'assigned_to' };
  const updates = Object.entries(input).filter(([key]) => columns[key]);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [field, value] of updates) {
      const oldValue = existing[columns[field]];
      if (String(oldValue ?? '') !== String(value ?? '')) {
        await client.query(`UPDATE bugs SET ${columns[field]} = $1, updated_at = NOW() WHERE id = $2`, [value ?? null, existing.id]);
        await client.query('INSERT INTO bug_history (bug_id, user_id, field, old_value, new_value) VALUES ($1, $2, $3, $4, $5)', [existing.id, req.user.id, field, oldValue ?? null, value ?? null]);
        if (field === 'assigned_to' && !oldValue && value && existing.status === 'open') {
          await client.query("UPDATE bugs SET status = 'assigned', updated_at = NOW() WHERE id = $1", [existing.id]);
          await client.query("INSERT INTO bug_history (bug_id, user_id, field, old_value, new_value) VALUES ($1, $2, 'status', 'open', 'assigned')", [existing.id, req.user.id]);
        }
        if (field === 'assigned_to' && oldValue && !value && existing.status === 'assigned') {
          await client.query("UPDATE bugs SET status = 'open', updated_at = NOW() WHERE id = $1", [existing.id]);
          await client.query("INSERT INTO bug_history (bug_id, user_id, field, old_value, new_value) VALUES ($1, $2, 'status', 'assigned', 'open')", [existing.id, req.user.id]);
        }
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
  const bug = await visibleBug(req, req.params.id);
  res.json({ bug });
}

export async function updateStatus(req, res) {
  const input = z.object({ status: z.enum(['open', 'assigned', 'in_progress', 'fixed', 'testing', 'closed', 'reopened']) }).parse(req.body);
  const bug = await visibleBug(req, req.params.id);
  if (!bug) return res.status(404).json({ error: 'Bug not found' });
  if (!canTransition(req.user.role, bug.status, input.status)) return res.status(403).json({ error: `Role ${req.user.role} cannot move a bug from ${bug.status} to ${input.status}` });
  if (req.user.role === 'developer' && Number(bug.assigned_to) !== Number(req.user.id)) return res.status(403).json({ error: 'Only the assigned developer can change this bug status' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE bugs SET status = $1, updated_at = NOW() WHERE id = $2', [input.status, bug.id]);
    await client.query('INSERT INTO bug_history (bug_id, user_id, field, old_value, new_value) VALUES ($1, $2, $3, $4, $5)', [bug.id, req.user.id, 'status', bug.status, input.status]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
  res.json({ bug: await visibleBug(req, req.params.id) });
}

export async function deleteBug(req, res) {
  const result = await pool.query('DELETE FROM bugs WHERE id = $1 RETURNING id', [req.params.id]);
  if (!result.rowCount) return res.status(404).json({ error: 'Bug not found' });
  res.status(204).end();
}

export async function addComment(req, res) {
  const input = commentSchema.parse(req.body);
  const bug = await visibleBug(req, req.params.id);
  if (!bug) return res.status(404).json({ error: 'Bug not found' });
  const { rows } = await pool.query('INSERT INTO comments (bug_id, user_id, comment) VALUES ($1, $2, $3) RETURNING id, bug_id, comment, created_at', [bug.id, req.user.id, input.comment]);
  res.status(201).json({ comment: { ...rows[0], user_id: req.user.id, user_name: req.user.name, role: req.user.role } });
}

export async function listComments(req, res) {
  const bug = await visibleBug(req, req.params.id);
  if (!bug) return res.status(404).json({ error: 'Bug not found' });
  const { rows } = await pool.query('SELECT c.id, c.bug_id, c.comment, c.created_at, u.id AS user_id, u.name AS user_name, u.role FROM comments c JOIN users u ON u.id = c.user_id WHERE c.bug_id = $1 ORDER BY c.created_at', [bug.id]);
  res.json({ comments: rows });
}
