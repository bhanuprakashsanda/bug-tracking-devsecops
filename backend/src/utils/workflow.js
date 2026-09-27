export const ROLES = ['admin', 'developer', 'tester', 'reporter'];
export const STATUSES = ['open', 'assigned', 'in_progress', 'fixed', 'testing', 'closed', 'reopened'];

const transitions = {
  open: { admin: ['assigned', 'in_progress'], developer: ['assigned', 'in_progress'] },
  assigned: { admin: ['in_progress', 'open'], developer: ['in_progress', 'open'] },
  in_progress: { admin: ['fixed', 'assigned'], developer: ['fixed', 'assigned'] },
  fixed: { admin: ['testing'], developer: ['testing'], tester: ['testing'] },
  testing: { admin: ['closed', 'reopened'], tester: ['closed', 'reopened'] },
  reopened: { admin: ['in_progress'], developer: ['in_progress'] },
  closed: { admin: ['reopened'] }
};

export function canTransition(role, current, next) {
  return transitions[current]?.[role]?.includes(next) ?? false;
}

export function visibleBugFilter(user) {
  if (user.role === 'admin' || user.role === 'tester') return { clause: '', values: [] };
  if (user.role === 'developer') return { clause: '(b.assigned_to = $1 OR b.reporter_id = $1)', values: [user.id] };
  return { clause: 'b.reporter_id = $1', values: [user.id] };
}
