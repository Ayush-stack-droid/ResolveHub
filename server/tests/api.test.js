import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Ticket from '../src/models/Ticket.js';
import { signToken } from '../src/middleware/auth.js';
const SECRET = 'integration-tests-only-not-a-production-secret';
const password = 'Test-pass-123!';
let mongo, app, admin, alice, bob, adminToken, aliceToken, bobToken;
const headers = (token) => ({ Authorization: 'Bearer ' + token });
const sample = {
  title: 'Production gateway issue',
  description: 'The gateway returns an error during sign in.',
  category: 'Infrastructure',
  priority: 'High',
};
const create = (token = aliceToken, fields = {}) =>
  request(app)
    .post('/api/tickets')
    .set(headers(token))
    .send({ ...sample, ...fields });
before(async () => {
  mongo = await MongoMemoryServer.create({
    instance: {
      args: [
        ...(process.platform === 'win32' ? [] : ['--nounixsocket']),
        '--setParameter',
        'diagnosticDataCollectionEnabled=false',
      ],
    },
  });
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Ticket.init()]);
  const passwordHash = await bcrypt.hash(password, 4);
  [admin, alice, bob] = await User.create([
    { name: 'Admin QA', email: 'admin@test.example', role: 'admin', passwordHash },
    { name: 'Alice QA', email: 'alice@test.example', passwordHash },
    { name: 'Bob QA', email: 'bob@test.example', passwordHash },
  ]);
  [adminToken, aliceToken, bobToken] = [admin, alice, bob].map((user) => signToken(user, SECRET));
  app = createApp({ jwtSecret: SECRET, clientOrigin: 'http://localhost:5173' });
});
beforeEach(async () => {
  await Ticket.deleteMany({});
});
after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('health endpoint confirms connection', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.database, 'connected');
});
test('register normalizes email, hashes password, and never returns hash', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'New Person', email: ' New@Test.Example ', password })
    .expect(201);
  assert.equal(res.body.user.email, 'new@test.example');
  assert.equal(res.body.user.role, 'requester');
  assert.equal(res.body.user.passwordHash, undefined);
  const saved = await User.findById(res.body.user._id).select('+passwordHash');
  assert.notEqual(saved.passwordHash, password);
  assert.ok(await bcrypt.compare(password, saved.passwordHash));
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'New Person', email: 'NEW@test.example', password })
    .expect(409);
});
test('registration rejects invalid input and privilege escalation', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'invalid', password: 'x' })
    .expect(400);
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Evil User', email: 'e@test.example', password, role: 'admin' })
    .expect(400);
});
test('login succeeds; invalid login returns 401; token authorizes /me', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: alice.email, password })
    .expect(200);
  assert.equal(res.body.user.passwordHash, undefined);
  await request(app)
    .post('/api/auth/login')
    .send({ email: alice.email, password: 'wrong' })
    .expect(401);
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'absent@test.example', password: 'wrong' })
    .expect(401);
  await request(app).get('/api/auth/me').set(headers(res.body.token)).expect(200);
});
test('missing, tampered and expired token are rejected', async () => {
  await request(app).get('/api/tickets').expect(401);
  await request(app).get('/api/tickets').set(headers('invalid')).expect(401);
  const expired = jwt.sign({}, SECRET, {
    subject: alice.id,
    expiresIn: -1,
    issuer: 'resolvehub',
    audience: 'resolvehub-web',
  });
  await request(app).get('/api/tickets').set(headers(expired)).expect(401);
});
test('create persists valid ticket and records creation activity', async () => {
  const res = await create().expect(201);
  const t = res.body.ticket;
  assert.equal(t.status, 'Open');
  assert.equal(t.createdBy._id, alice.id);
  assert.equal(t.activity.length, 1);
  assert.ok(/^RH-[A-F0-9]{8}$/.test(t.code));
  assert.equal((await Ticket.findById(t._id)).title, sample.title);
});
test('invalid create payload and unsupported fields rejected', async () => {
  await create(aliceToken, { title: 'x', priority: 'Urgent' }).expect(400);
  await create(aliceToken, { status: 'Closed' }).expect(400);
  assert.equal(await Ticket.countDocuments(), 0);
});
test('requesters see only own tickets and cannot access other tickets', async () => {
  const id = (await create().expect(201)).body.ticket._id;
  await create(bobToken).expect(201);
  const al = await request(app).get('/api/tickets').set(headers(aliceToken)).expect(200);
  const ad = await request(app).get('/api/tickets').set(headers(adminToken)).expect(200);
  assert.equal(al.body.total, 1);
  assert.equal(ad.body.total, 2);
  await request(app)
    .get('/api/tickets/' + id)
    .set(headers(bobToken))
    .expect(404);
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(bobToken))
    .send({ title: 'Unauthorized edit' })
    .expect(404);
  await request(app)
    .delete('/api/tickets/' + id)
    .set(headers(bobToken))
    .expect(404);
  await request(app)
    .post('/api/tickets/' + id + '/comments')
    .set(headers(bobToken))
    .send({ body: 'Hello' })
    .expect(404);
});
test('requester edits open ticket but not status or assignment', async () => {
  const id = (await create().expect(201)).body.ticket._id;
  const r = await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(aliceToken))
    .send({ title: 'Updated valid title' })
    .expect(200);
  assert.equal(r.body.ticket.title, 'Updated valid title');
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(aliceToken))
    .send({ status: 'Resolved' })
    .expect(403);
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(aliceToken))
    .send({ assignee: admin.id })
    .expect(403);
});
test('admin assigns ticket, progresses status, resolves and reopens', async () => {
  const id = (await create().expect(201)).body.ticket._id;
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(adminToken))
    .send({ assignee: alice.id })
    .expect(400);
  const patch = (body) =>
    request(app)
      .patch('/api/tickets/' + id)
      .set(headers(adminToken))
      .send(body);
  const inProgress = await patch({ assignee: admin.id, status: 'In Progress' }).expect(200);
  assert.equal(inProgress.body.ticket.assignee._id, admin.id);
  assert.ok(inProgress.body.ticket.activity.some((a) => a.action.includes('Changed status')));
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(aliceToken))
    .send({ title: 'Another title' })
    .expect(403);
  await patch({ status: 'Resolved' }).expect(200);
  await patch({ status: 'Open' }).expect(400);
  await patch({ status: 'Closed' }).expect(200);
  const r = await patch({ status: 'Open', assignee: null }).expect(200);
  assert.equal(r.body.ticket.assignee, null);
});
test('comment is persisted with author and closed tickets reject comments', async () => {
  const id = (await create().expect(201)).body.ticket._id;
  const r = await request(app)
    .post('/api/tickets/' + id + '/comments')
    .set(headers(aliceToken))
    .send({ body: 'Tested the connection again.' })
    .expect(201);
  assert.equal(r.body.ticket.comments[0].author._id, alice.id);
  assert.equal((await Ticket.findById(id)).comments.length, 1);
  await request(app)
    .post('/api/tickets/' + id + '/comments')
    .set(headers(aliceToken))
    .send({ body: '  ' })
    .expect(400);
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(adminToken))
    .send({ status: 'Closed' })
    .expect(200);
  await request(app)
    .post('/api/tickets/' + id + '/comments')
    .set(headers(aliceToken))
    .send({ body: 'Another comment' })
    .expect(409);
});
test('search escapes regex, filters, sorts, paginates and counts properly', async () => {
  await create(aliceToken, { title: '[gateway] error', priority: 'Critical' }).expect(201);
  const other = (
    await create(aliceToken, {
      title: 'Network incident',
      category: 'Network',
      priority: 'Low',
    }).expect(201)
  ).body.ticket;
  const find = (qs) => request(app).get('/api/tickets').query(qs).set(headers(aliceToken));
  assert.equal((await find({ search: '[gateway]' }).expect(200)).body.total, 1);
  assert.equal((await find({ search: '.*' }).expect(200)).body.total, 0);
  assert.equal(
    (await find({ priority: 'Low', category: 'Network' }).expect(200)).body.items[0]._id,
    other._id,
  );
  const page = await find({ page: 2, limit: 1, sort: 'oldest' }).expect(200);
  assert.equal(page.body.pages, 2);
  assert.equal(page.body.items[0]._id, other._id);
  await find({ limit: 1000 }).expect(400);
  await request(app)
    .patch('/api/tickets/' + other._id)
    .set(headers(adminToken))
    .send({ assignee: admin.id, status: 'Resolved' })
    .expect(200);
  assert.equal((await find({ completion: '1' }).expect(200)).body.total, 1);
  assert.equal(
    (await request(app).get('/api/tickets?assigned=me').set(headers(adminToken)).expect(200)).body
      .total,
    1,
  );
});
test('overview statistics honor requester scope and derive real counts', async () => {
  const id = (await create().expect(201)).body.ticket._id;
  await create(bobToken, { priority: 'Critical' }).expect(201);
  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(adminToken))
    .send({ status: 'Resolved' })
    .expect(200);
  const own = await request(app).get('/api/tickets/stats').set(headers(aliceToken)).expect(200);
  assert.equal(own.body.total, 1);
  assert.equal(own.body.status.Resolved, 1);
  assert.equal(own.body.priority.Critical, 0);
  const all = await request(app).get('/api/tickets/stats').set(headers(adminToken)).expect(200);
  assert.equal(all.body.total, 2);
  assert.equal(all.body.priority.Critical, 1);
});
test('requester may delete open own ticket, admin may delete closed ticket', async () => {
  const id = (await create().expect(201)).body.ticket._id;
  await request(app)
    .delete('/api/tickets/' + id)
    .set(headers(aliceToken))
    .expect(204);
  assert.equal(await Ticket.findById(id), null);
  const id2 = (await create().expect(201)).body.ticket._id;
  await request(app)
    .patch('/api/tickets/' + id2)
    .set(headers(adminToken))
    .send({ status: 'Closed' })
    .expect(200);
  await request(app)
    .delete('/api/tickets/' + id2)
    .set(headers(aliceToken))
    .expect(403);
  await request(app)
    .delete('/api/tickets/' + id2)
    .set(headers(adminToken))
    .expect(204);
  assert.equal(await Ticket.findById(id2), null);
});
test('admin team endpoint is protected and data is sanitized', async () => {
  await request(app).get('/api/auth/team').set(headers(aliceToken)).expect(403);
  const res = await request(app).get('/api/auth/team').set(headers(adminToken)).expect(200);
  assert.equal(res.body.users.length, 1);
  assert.equal(res.body.users[0].passwordHash, undefined);
});
test('invalid ID, missing route, and bad JSON yield safe errors', async () => {
  await request(app).get('/api/tickets/invalid').set(headers(adminToken)).expect(400);
  await request(app)
    .get('/api/tickets/507f1f77bcf86cd799439011')
    .set(headers(adminToken))
    .expect(404);
  await request(app).get('/api/nothing').expect(404);
  await request(app)
    .post('/api/tickets')
    .set(headers(aliceToken))
    .set('Content-Type', 'application/json')
    .send('{invalid')
    .expect(400);
});

// Additional integration tests — Code0-assisted improvements

// Test 17: Ticket title and description maximum lengths
test('ticket title and description enforce maximum lengths', async () => {
  const valid = await create(aliceToken, {
    title: 'T'.repeat(120),
    description: 'D'.repeat(3000),
  }).expect(201);

  assert.equal(valid.body.ticket.title.length, 120);
  assert.equal(valid.body.ticket.description.length, 3000);

  await create(aliceToken, {
    title: 'T'.repeat(121),
  }).expect(400);

  await create(aliceToken, {
    description: 'D'.repeat(3001),
  }).expect(400);

  assert.equal(await Ticket.countDocuments(), 1);
});

// Test 18: Invalid status transition and database consistency
test('closed ticket rejects invalid transition without changing persisted state', async () => {
  const id = (await create().expect(201)).body.ticket._id;

  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(adminToken))
    .send({ status: 'Closed' })
    .expect(200);

  const before = await Ticket.findById(id).lean();

  assert.equal(before.status, 'Closed');

  await request(app)
    .patch('/api/tickets/' + id)
    .set(headers(adminToken))
    .send({ status: 'Resolved' })
    .expect(400);

  const after = await Ticket.findById(id).lean();

  assert.equal(after.status, before.status);
  assert.equal(after.activity.length, before.activity.length);
  assert.equal(after.__v, before.__v);
});

// Test 19: Concurrent duplicate registration
test('concurrent registrations for the same email create only one account', async () => {
  const payload = {
    name: 'Concurrent Person',
    email: 'concurrent-register@test.example',
    password,
  };

  const responses = await Promise.all([
    request(app)
      .post('/api/auth/register')
      .send(payload),

    request(app)
      .post('/api/auth/register')
      .send(payload),
  ]);

  assert.deepEqual(
    responses
      .map((response) => response.status)
      .sort((a, b) => a - b),
    [201, 409],
  );

  assert.equal(
    await User.countDocuments({ email: payload.email }),
    1,
  );
});

// Test 20: Comment maximum length validation
test('comment length limit is inclusive and oversized comments are not persisted', async () => {
  const id = (await create().expect(201)).body.ticket._id;

  const accepted = await request(app)
    .post('/api/tickets/' + id + '/comments')
    .set(headers(aliceToken))
    .send({ body: 'C'.repeat(2000) })
    .expect(201);

  assert.equal(accepted.body.ticket.comments.length, 1);

  assert.equal(
    accepted.body.ticket.comments[0].body.length,
    2000,
  );

  await request(app)
    .post('/api/tickets/' + id + '/comments')
    .set(headers(aliceToken))
    .send({ body: 'C'.repeat(2001) })
    .expect(400);

  const saved = await Ticket.findById(id);

  assert.equal(saved.comments.length, 1);
  assert.equal(saved.comments[0].body.length, 2000);
});

// Test 21: Pagination boundary validation
test('pagination enforces page bounds and handles a valid page beyond results', async () => {
  await create().expect(201);

  const findPage = (page) =>
    request(app)
      .get('/api/tickets')
      .query({ page, limit: 1 })
      .set(headers(aliceToken));

  await findPage(0).expect(400);

  const lastAllowedPage = await findPage(10000).expect(200);

  assert.deepEqual(lastAllowedPage.body.items, []);
  assert.equal(lastAllowedPage.body.total, 1);
  assert.equal(lastAllowedPage.body.page, 10000);
  assert.equal(lastAllowedPage.body.pages, 1);

  await findPage(10001).expect(400);
});