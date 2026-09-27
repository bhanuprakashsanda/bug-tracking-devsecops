import test from 'node:test';
import assert from 'node:assert/strict';
import { canTransition, visibleBugFilter } from '../src/utils/workflow.js';

test('only the intended roles may advance through the bug workflow', () => {
  assert.equal(canTransition('developer', 'open', 'in_progress'), true);
  assert.equal(canTransition('developer', 'in_progress', 'fixed'), true);
  assert.equal(canTransition('tester', 'testing', 'closed'), true);
  assert.equal(canTransition('reporter', 'open', 'closed'), false);
  assert.equal(canTransition('developer', 'testing', 'closed'), false);
  assert.equal(canTransition('tester', 'open', 'in_progress'), false);
});

test('testing can reject a fix and developers can resume reopened work', () => {
  assert.equal(canTransition('tester', 'testing', 'reopened'), true);
  assert.equal(canTransition('developer', 'reopened', 'in_progress'), true);
  assert.equal(canTransition('reporter', 'reopened', 'in_progress'), false);
});

test('bug visibility is scoped to each non-admin role', () => {
  assert.deepEqual(visibleBugFilter({ id: 17, role: 'reporter' }), { clause: 'b.reporter_id = $1', values: [17] });
  assert.deepEqual(visibleBugFilter({ id: 23, role: 'developer' }), { clause: '(b.assigned_to = $1 OR b.reporter_id = $1)', values: [23] });
  assert.deepEqual(visibleBugFilter({ id: 2, role: 'tester' }), { clause: '', values: [] });
  assert.deepEqual(visibleBugFilter({ id: 1, role: 'admin' }), { clause: '', values: [] });
});
