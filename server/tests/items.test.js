import request from 'supertest';
import { app, setupDB, clearDB, teardownDB, createUser } from './helpers.js';

beforeAll(setupDB);
afterEach(clearDB);
afterAll(teardownDB);

const newItem = (auth, body = {}) =>
  request(app)
    .post('/api/items')
    .set(auth)
    .send({ title: 'Clean Code', category: 'book', ...body });

describe('items CRUD', () => {
  it('creates an item owned by the caller', async () => {
    const { user, auth } = await createUser();
    const res = await newItem(auth, { description: 'Robert C. Martin' });

    expect(res.status).toBe(201);
    expect(res.body.item.owner).toBe(user._id);
    expect(res.body.item.status).toBe('available');
  });

  it('rejects unknown fields and bad categories', async () => {
    const { auth } = await createUser();
    const extra = await newItem(auth, { status: 'borrowed' });
    const badCat = await newItem(auth, { category: 'spaceship' });
    expect(extra.status).toBe(400);
    expect(badCat.status).toBe(400);
  });

  it('returns 400 for a malformed id and 404 for a missing one', async () => {
    const { auth } = await createUser();
    const bad = await request(app).get('/api/items/not-an-id').set(auth);
    const missing = await request(app).get('/api/items/507f1f77bcf86cd799439011').set(auth);
    expect(bad.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('only lets the owner update or delete', async () => {
    const owner = await createUser();
    const other = await createUser();
    const { body } = await newItem(owner.auth);
    const id = body.item._id;

    const patch = await request(app).patch(`/api/items/${id}`).set(other.auth).send({ title: 'Mine now' });
    const del = await request(app).delete(`/api/items/${id}`).set(other.auth);
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);

    const ok = await request(app).patch(`/api/items/${id}`).set(owner.auth).send({ condition: 'worn' });
    expect(ok.status).toBe(200);
    expect(ok.body.item.condition).toBe('worn');
  });

  it('rejects an empty update', async () => {
    const { auth } = await createUser();
    const { body } = await newItem(auth);
    const res = await request(app).patch(`/api/items/${body.item._id}`).set(auth).send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/items', () => {
  it('filters by search, category and mine, and paginates', async () => {
    const a = await createUser();
    const b = await createUser();
    await newItem(a.auth, { title: 'Harry Potter', category: 'book' });
    await newItem(a.auth, { title: 'Drill', category: 'tool' });
    await newItem(b.auth, { title: 'Badminton racket', category: 'sports' });

    const search = await request(app).get('/api/items?search=harr').set(a.auth);
    expect(search.body.items.map((i) => i.title)).toEqual(['Harry Potter']);

    const tools = await request(app).get('/api/items?category=tool').set(a.auth);
    expect(tools.body.total).toBe(1);

    const mine = await request(app).get('/api/items?mine=true').set(b.auth);
    expect(mine.body.items).toHaveLength(1);

    const page = await request(app).get('/api/items?limit=2&page=2').set(a.auth);
    expect(page.body.items).toHaveLength(1);
    expect(page.body.pages).toBe(2);
  });

  it('treats regex characters in search literally', async () => {
    const { auth } = await createUser();
    await newItem(auth, { title: 'C++ Primer' });
    const res = await request(app).get(`/api/items?search=${encodeURIComponent('C++')}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
  });

  it('validates query params', async () => {
    const { auth } = await createUser();
    const res = await request(app).get('/api/items?limit=500').set(auth);
    expect(res.status).toBe(400);
  });
});
