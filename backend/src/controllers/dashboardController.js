import { pool } from '../config/db.js';
import { visibleBugFilter } from '../utils/workflow.js';

export async function getDashboard(req, res) {
  const access = visibleBugFilter(req.user);
  const where = access.clause ? `WHERE ${access.clause}` : '';
  const [totals, statuses, priorities, severities, recent] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status IN ('open','assigned','reopened'))::int AS open, COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress, COUNT(*) FILTER (WHERE status = 'fixed')::int AS fixed, COUNT(*) FILTER (WHERE status = 'testing')::int AS testing, COUNT(*) FILTER (WHERE status = 'closed')::int AS closed, COUNT(*) FILTER (WHERE severity IN ('critical','blocker'))::int AS critical, COUNT(*) FILTER (WHERE priority = 'high')::int AS high_priority FROM bugs b ${where}`, access.values),
    pool.query(`SELECT status AS name, COUNT(*)::int AS value FROM bugs b ${where} GROUP BY status ORDER BY status`, access.values),
    pool.query(`SELECT priority AS name, COUNT(*)::int AS value FROM bugs b ${where} GROUP BY priority ORDER BY priority`, access.values),
    pool.query(`SELECT severity AS name, COUNT(*)::int AS value FROM bugs b ${where} GROUP BY severity ORDER BY severity`, access.values),
    pool.query(`SELECT b.id, b.bug_number, b.title, b.priority, b.severity, b.status, b.updated_at, r.name AS reporter_name, a.name AS assignee_name FROM bugs b JOIN users r ON r.id = b.reporter_id LEFT JOIN users a ON a.id = b.assigned_to ${where} ORDER BY b.updated_at DESC LIMIT 6`, access.values)
  ]);
  res.json({ stats: totals.rows[0], byStatus: statuses.rows, byPriority: priorities.rows, bySeverity: severities.rows, recent: recent.rows });
}
