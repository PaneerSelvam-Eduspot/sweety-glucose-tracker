const { request, app, db, resetDb, registerUser, authHeader } = require('./helpers');

const DATE = '2026-11-15';

let token;

beforeEach(async () => {
  await resetDb();
  ({ token } = await registerUser());
});
afterAll(() => db.pool.end());

function addReading(tkn, body = {}) {
  return request(app)
    .post('/api/readings')
    .set(authHeader(tkn))
    .send({ reading_date: DATE, slot: 'morning', value: 110, ...body });
}

describe('POST /api/readings validation', () => {
  test('creates a valid reading', async () => {
    const res = await addReading(token);

    expect(res.status).toBe(201);
    expect(res.body.reading).toMatchObject({
      reading_date: DATE,
      slot: 'morning',
      value: 110,
    });
  });

  test('requires a value', async () => {
    const res = await addReading(token, { value: '' });

    expect(res.status).toBe(400);
    expect(res.body.errors.value).toBe('Please enter a glucose value.');
  });

  test.each([39, 601, 120.5, 'abc'])('rejects value %p', async (value) => {
    const res = await addReading(token, { value });

    expect(res.status).toBe(400);
    expect(res.body.errors.value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test.each([40, 600])('accepts the boundary value %p', async (value) => {
    const res = await addReading(token, { value });
    expect(res.status).toBe(201);
  });

  test('rejects a future date', async () => {
    const res = await addReading(token, { reading_date: '2999-01-01' });

    expect(res.status).toBe(400);
    expect(res.body.errors.reading_date).toBe('Date cannot be in the future.');
  });

  test('rejects a second reading for the same slot and date', async () => {
    await addReading(token, { slot: 'after_lunch' });
    const res = await addReading(token, { slot: 'after_lunch', value: 150 });

    expect(res.status).toBe(409);
    expect(res.body.errors.slot).toBe('You already have an After lunch reading for this date.');
  });

  test('allows the same slot on a different date', async () => {
    await addReading(token);
    const res = await addReading(token, { reading_date: '2026-11-16' });
    expect(res.status).toBe(201);
  });

  test('a full day of 4 readings accepts no fifth', async () => {
    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      const ok = await addReading(token, { slot });
      expect(ok.status).toBe(201);
    }
    const fifth = await addReading(token, { slot: 'morning' });
    expect(fifth.status).toBe(409);
  });
});

describe('PUT and DELETE /api/readings/:id', () => {
  test('edits a reading without a false duplicate error', async () => {
    const created = await addReading(token);
    const id = created.body.reading.id;

    const res = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(token))
      .send({ reading_date: DATE, slot: 'morning', value: 125 });

    expect(res.status).toBe(200);
    expect(res.body.reading.value).toBe(125);
  });

  test('blocks editing a reading onto a slot that is already taken', async () => {
    await addReading(token, { slot: 'morning' });
    const second = await addReading(token, { slot: 'after_lunch' });

    const res = await request(app)
      .put(`/api/readings/${second.body.reading.id}`)
      .set(authHeader(token))
      .send({ reading_date: DATE, slot: 'morning', value: 140 });

    expect(res.status).toBe(409);
    expect(res.body.errors.slot).toBe('You already have a Morning (fasting) reading for this date.');
  });

  test('deletes a reading, then returns 404 for it', async () => {
    const created = await addReading(token);
    const id = created.body.reading.id;

    const first = await request(app).delete(`/api/readings/${id}`).set(authHeader(token));
    const second = await request(app).delete(`/api/readings/${id}`).set(authHeader(token));

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });
});

describe('ownership', () => {
  test('a user only sees their own readings', async () => {
    await addReading(token);
    const other = await registerUser({ email: 'other@example.com' });

    const res = await request(app).get('/api/readings').set(authHeader(other.token));

    expect(res.status).toBe(200);
    expect(res.body.readings).toEqual([]);
  });

  test("a user cannot edit or delete someone else's reading", async () => {
    const created = await addReading(token);
    const id = created.body.reading.id;
    const other = await registerUser({ email: 'other@example.com' });

    const put = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(other.token))
      .send({ reading_date: DATE, slot: 'morning', value: 300 });
    const del = await request(app).delete(`/api/readings/${id}`).set(authHeader(other.token));

    expect(put.status).toBe(404);
    expect(del.status).toBe(404);

    const { rows } = await db.query('SELECT value FROM readings WHERE id = $1', [id]);
    expect(rows[0].value).toBe(110);
  });
});