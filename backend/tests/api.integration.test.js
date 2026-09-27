import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { migrate } from '../src/config/migrate.js';

const enabled = Boolean(process.env.DATABASE_URL);
test.after(async () => pool.end());

test('HTTP API authenticates roles and persists the bug lifecycle', { skip: !enabled }, async () => {
  await migrate();
  await pool.query('TRUNCATE bug_history, comments, bugs, users RESTART IDENTITY CASCADE');
  const passwordHash = await bcrypt.hash('DemoPassword2026!', 4);
  const fixtures = {};
  for (const [role, name] of [['admin', 'Admin User'], ['developer', 'Dev User'], ['tester', 'Test User'], ['reporter', 'Report User'], ['reporter', 'Outside User']]) {
    const email = `${role}-${name.split(' ')[0].toLowerCase()}@example.test`;
    const { rows } = await pool.query('INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role', [name, email, passwordHash, role]);
    fixtures[name] = rows[0];
  }
  const app = createApp();
  const tokenFor = (user) => jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET, { issuer: 'bug-tracker', expiresIn: '8h' });
  const auth = (user) => ({ Authorization: `Bearer ${tokenFor(user)}` });

  assert.equal((await request(app).get('/api/bugs')).status, 401);
  assert.equal((await request(app).get('/api/health')).status, 200);
  const login = await request(app).post('/api/auth/login').send({ email: fixtures['Report User'].email, password: 'DemoPassword2026!' });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'reporter');
  assert.equal((await request(app).post('/api/auth/login').send({ email: fixtures['Report User'].email, password: 'wrong' })).status, 401);
  assert.equal((await request(app).get('/api/bugs/not-a-number').set(auth(fixtures['Report User']))).status, 400);
  assert.equal((await request(app).get('/api/bugs?status=not-a-status').set(auth(fixtures['Report User']))).status, 400);

  const created = await request(app).post('/api/bugs').set(auth(fixtures['Report User'])).send({ title: 'Login button is not working', description: 'After entering valid credentials, the login button does not submit the form.', category: 'Authentication', priority: 'high', severity: 'major' });
  assert.equal(created.status, 201);
  assert.match(created.body.bug.bug_number, /^BUG-\d{5}$/);
  const bugId = created.body.bug.id;
  const second = await request(app).post('/api/bugs').set(auth(fixtures['Outside User'])).send({ title: 'A separate reporter issue', description: 'A different user should not see this issue in their private queue.', priority: 'low', severity: 'minor' });
  assert.equal(second.status, 201);
  assert.notEqual(second.body.bug.bug_number, created.body.bug.bug_number);

  const forbiddenMove = await request(app).put(`/api/bugs/${bugId}/status`).set(auth(fixtures['Report User'])).send({ status: 'closed' });
  assert.equal(forbiddenMove.status, 403);
  const assigned = await request(app).put(`/api/bugs/${bugId}/assign`).set(auth(fixtures['Admin User'])).send({ assigned_to: fixtures['Dev User'].id });
  assert.equal(assigned.status, 200);
  assert.equal(assigned.body.bug.status, 'assigned');
  const unassignedIssue = await request(app).post('/api/bugs').set(auth(fixtures['Admin User'])).send({ title: 'Assignment can be cleared', description: 'Removing the assigned developer should return the issue to the open queue.', priority: 'low', severity: 'minor', assigned_to: fixtures['Dev User'].id });
  assert.equal(unassignedIssue.status, 201);
  assert.equal(unassignedIssue.body.bug.status, 'assigned');
  const cleared = await request(app).put(`/api/bugs/${unassignedIssue.body.bug.id}/assign`).set(auth(fixtures['Admin User'])).send({ assigned_to: null });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.bug.status, 'open');
  assert.equal((await request(app).get('/api/bugs').set(auth(fixtures['Outside User']))).body.pagination.total, 1);
  assert.equal((await request(app).get(`/api/bugs/${bugId}`).set(auth(fixtures['Outside User']))).status, 404);

  for (const status of ['in_progress', 'fixed', 'testing']) {
    const result = await request(app).put(`/api/bugs/${bugId}/status`).set(auth(fixtures['Dev User'])).send({ status });
    assert.equal(result.status, 200, `developer can move to ${status}`);
  }
  const closed = await request(app).put(`/api/bugs/${bugId}/status`).set(auth(fixtures['Test User'])).send({ status: 'closed' });
  assert.equal(closed.status, 200);
  assert.equal(closed.body.bug.status, 'closed');

  const comment = await request(app).post(`/api/bugs/${bugId}/comments`).set(auth(fixtures['Report User'])).send({ comment: 'Verified in the latest browser build.' });
  assert.equal(comment.status, 201);
  const comments = await request(app).get(`/api/bugs/${bugId}/comments`).set(auth(fixtures['Report User']));
  assert.equal(comments.body.comments.length, 1);
  const detail = await request(app).get(`/api/bugs/${bugId}`).set(auth(fixtures['Report User']));
  assert.equal(detail.body.history.length, 6);
  assert.equal((await request(app).delete(`/api/bugs/${bugId}`).set(auth(fixtures['Report User']))).status, 403);

  const roleUpdate = await request(app).put(`/api/users/${fixtures['Outside User'].id}`).set(auth(fixtures['Admin User'])).send({ role: 'tester' });
  assert.equal(roleUpdate.status, 200);
  assert.equal(roleUpdate.body.user.role, 'tester');
  assert.equal((await request(app).get('/api/bugs').set(auth(fixtures['Outside User']))).body.pagination.total, 3);
  assert.equal((await request(app).put(`/api/users/${fixtures['Admin User'].id}`).set(auth(fixtures['Admin User'])).send({ role: 'reporter' })).status, 400);
  assert.equal((await request(app).delete(`/api/users/${fixtures['Outside User'].id}`).set(auth(fixtures['Admin User']))).status, 409);
  assert.equal((await request(app).delete(`/api/bugs/${bugId}`).set(auth(fixtures['Admin User']))).status, 204);
  const createdUser = await request(app).post('/api/users').set(auth(fixtures['Admin User'])).send({ name: 'New Tester', email: 'new-tester@example.test', password: 'NewPassword2026!', role: 'tester' });
  assert.equal(createdUser.status, 201);
  assert.equal((await request(app).delete(`/api/users/${createdUser.body.user.id}`).set(auth(fixtures['Admin User']))).status, 204);

  const profile = await request(app).put('/api/auth/profile').set(auth(fixtures['Report User'])).send({ name: 'Riley Updated', current_password: 'DemoPassword2026!', new_password: 'NewDemoPassword2026!' });
  assert.equal(profile.status, 200);
  assert.equal(profile.body.user.name, 'Riley Updated');
  assert.equal((await request(app).post('/api/auth/login').send({ email: fixtures['Report User'].email, password: 'DemoPassword2026!' })).status, 401);
  assert.equal((await request(app).post('/api/auth/login').send({ email: fixtures['Report User'].email, password: 'NewDemoPassword2026!' })).status, 200);
});
