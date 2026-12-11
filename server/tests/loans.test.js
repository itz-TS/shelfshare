import request from 'supertest';
import { Item } from '../src/models/Item.js';
import { Loan } from '../src/models/Loan.js';
import { app, setupDB, clearDB, teardownDB, createUser, daysFromNow } from './helpers.js';

beforeAll(setupDB);
afterEach(clearDB);
afterAll(teardownDB);

async function setup() {
  const owner = await createUser();
  const borrower = await createUser();
  const { body } = await request(app)
    .post('/api/items')
    .set(owner.auth)
    .send({ title: 'Projector', category: 'electronics' });
  return { owner, borrower, itemId: body.item._id };
}

const borrow = (auth, itemId, dueDate = daysFromNow(7)) =>
  request(app).post(`/api/items/${itemId}/borrow`).set(auth).send({ dueDate });

describe('borrowing', () => {
  it('marks the item borrowed and links the loan', async () => {
    const { borrower, itemId } = await setup();
    const res = await borrow(borrower.auth, itemId);

    expect(res.status).toBe(201);
    const item = await Item.findById(itemId);
    expect(item.status).toBe('borrowed');
    expect(item.currentLoan.toString()).toBe(res.body.loan._id);
  });

  it("won't let the owner borrow their own item", async () => {
    const { owner, itemId } = await setup();
    const res = await borrow(owner.auth, itemId);
    expect(res.status).toBe(400);
  });

  it('rejects a second borrow with 409', async () => {
    const { borrower, itemId } = await setup();
    const third = await createUser();
    await borrow(borrower.auth, itemId);
    const res = await borrow(third.auth, itemId);
    expect(res.status).toBe(409);
  });

  it('only one of two simultaneous borrows succeeds', async () => {
    const { borrower, itemId } = await setup();
    const third = await createUser();
    const results = await Promise.all([borrow(borrower.auth, itemId), borrow(third.auth, itemId)]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await Loan.countDocuments({ item: itemId })).toBe(1);
  });

  it('validates the due date', async () => {
    const { borrower, itemId } = await setup();
    const past = await borrow(borrower.auth, itemId, daysFromNow(-1));
    const tooFar = await borrow(borrower.auth, itemId, daysFromNow(90));
    const junk = await borrow(borrower.auth, itemId, 'tomorrow-ish');
    expect([past.status, tooFar.status, junk.status]).toEqual([400, 400, 400]);
  });

  it('blocks deleting an item that is lent out', async () => {
    const { owner, borrower, itemId } = await setup();
    await borrow(borrower.auth, itemId);
    const res = await request(app).delete(`/api/items/${itemId}`).set(owner.auth);
    expect(res.status).toBe(409);
  });
});

describe('returning', () => {
  it('closes the loan and frees the item', async () => {
    const { borrower, itemId } = await setup();
    const { body } = await borrow(borrower.auth, itemId);

    const res = await request(app).post(`/api/loans/${body.loan._id}/return`).set(borrower.auth);
    expect(res.status).toBe(200);
    expect(res.body.loan.returnedAt).not.toBeNull();

    const item = await Item.findById(itemId);
    expect(item.status).toBe('available');
    expect(item.currentLoan).toBeNull();
  });

  it('lets the owner mark it returned too', async () => {
    const { owner, borrower, itemId } = await setup();
    const { body } = await borrow(borrower.auth, itemId);
    const res = await request(app).post(`/api/loans/${body.loan._id}/return`).set(owner.auth);
    expect(res.status).toBe(200);
  });

  it('forbids strangers and double returns', async () => {
    const { borrower, itemId } = await setup();
    const stranger = await createUser();
    const { body } = await borrow(borrower.auth, itemId);
    const url = `/api/loans/${body.loan._id}/return`;

    expect((await request(app).post(url).set(stranger.auth)).status).toBe(403);
    expect((await request(app).post(url).set(borrower.auth)).status).toBe(200);
    expect((await request(app).post(url).set(borrower.auth)).status).toBe(409);
  });

  it('keeps history across multiple loans', async () => {
    const { owner, borrower, itemId } = await setup();
    const first = await borrow(borrower.auth, itemId);
    await request(app).post(`/api/loans/${first.body.loan._id}/return`).set(borrower.auth);
    await borrow(borrower.auth, itemId);

    const res = await request(app).get(`/api/items/${itemId}/history`).set(owner.auth);
    expect(res.body.loans).toHaveLength(2);
  });
});

describe('loan lists and stats', () => {
  it('reports overdue loans to both sides', async () => {
    const { owner, borrower, itemId } = await setup();
    const { body } = await borrow(borrower.auth, itemId);
    // push the due date into the past directly; the API won't allow it
    await Loan.updateOne({ _id: body.loan._id }, { dueDate: new Date(Date.now() - 86400000) });

    const ownerStats = await request(app).get('/api/loans/stats').set(owner.auth);
    const borrowerStats = await request(app).get('/api/loans/stats').set(borrower.auth);
    expect(ownerStats.body).toMatchObject({ myItems: 1, lentOut: 1, overdue: 1 });
    expect(borrowerStats.body).toMatchObject({ borrowing: 1, overdue: 1 });

    const list = await request(app).get('/api/loans?role=borrower&active=true').set(borrower.auth);
    expect(list.body.loans[0].isOverdue).toBe(true);
    expect(list.body.loans[0].item.title).toBe('Projector');
  });
});

describe('misc', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/not found/);
  });

  it('handles malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Malformed JSON body');
  });
});
