import request from 'supertest';
import { app, setupDB, clearDB, teardownDB, createUser } from './helpers.js';

beforeAll(setupDB);
afterEach(clearDB);
afterAll(teardownDB);

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without the password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'ASHA@Example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('asha@example.com');
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects a duplicate email with 409', async () => {
    await createUser({ email: 'dup@test.dev' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Dup', email: 'dup@test.dev', password: 'secret123' });
    expect(res.status).toBe(409);
  });

  it('returns field-level validation errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'nope', password: 'short' });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    await createUser({ email: 'login@test.dev', password: 'password123' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.dev', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('gives the same error for wrong password and unknown email', async () => {
    await createUser({ email: 'login@test.dev' });
    const wrongPw = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.dev', password: 'wrongpass1' });
    const noUser = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@test.dev', password: 'wrongpass1' });

    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPw.body.error.message).toBe(noUser.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('requires a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects a tampered token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  it('returns the current user', async () => {
    const { user, auth } = await createUser();
    const res = await request(app).get('/api/auth/me').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.user._id).toBe(user._id);
  });
});
