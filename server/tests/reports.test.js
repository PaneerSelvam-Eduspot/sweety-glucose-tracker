const { request, app, db, resetDb, registerUser, authHeader } = require('./helpers');
const { getReportRanges } = require('../src/utils/dateRanges');

let token;

beforeEach(async () => {
  await resetDb();
  ({ token } = await registerUser());
});
afterAll(() => db.pool.end());

async function seed(rows) {
  for (const [date, slot, value] of rows) {
    await db.query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES (1, $1, $2, $3)',
      [date, slot, value]
    );
  }
}

function getReport(date, tkn = token) {
  return request(app).get(`/api/reports?date=${date}`).set(authHeader(tkn));
}

describe('GET /api/reports', () => {
  test('daily report: highest, lowest, average (1 decimal), count and ordered list', async () => {
    await seed([
      ['2026-10-15', 'after_lunch', 151],
      ['2026-10-15', 'morning', 100],
      ['2026-10-15', 'after_dinner', 120],
    ]);

    const { body } = await getReport('2026-10-15');

    expect(body.daily).toMatchObject({ count: 3, highest: 151, lowest: 100, average: 123.7 });
    expect(body.daily.readings.map((r) => r.slot)).toEqual([
      'morning',
      'after_lunch',
      'after_dinner',
    ]);
  });

  test('month-to-date runs from the 1st to the selected date only', async () => {
    await seed([
      ['2026-10-01', 'morning', 100],
      ['2026-10-15', 'morning', 200],
      ['2026-10-16', 'morning', 400],
      ['2026-09-30', 'morning', 50],
    ]);

    const { body } = await getReport('2026-10-15');

    expect(body.monthToDate).toMatchObject({
      from: '2026-10-01',
      to: '2026-10-15',
      count: 2,
      highest: 200,
      lowest: 100,
      average: 150,
    });
  });

  test('monthly report covers the whole previous month', async () => {
    await seed([
      ['2026-09-01', 'morning', 80],
      ['2026-09-30', 'morning', 160],
      ['2026-10-01', 'morning', 300],
      ['2026-08-31', 'morning', 500],
    ]);

    const { body } = await getReport('2026-10-15');

    expect(body.previousMonth).toMatchObject({
      from: '2026-09-01',
      to: '2026-09-30',
      count: 2,
      highest: 160,
      lowest: 80,
      average: 120,
    });
  });

  test('empty ranges return count 0 and null values', async () => {
    const { body } = await getReport('2026-10-15');

    expect(body.daily).toMatchObject({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
    expect(body.daily.readings).toEqual([]);
  });

  test('reports only include the logged-in user', async () => {
    await seed([['2026-10-15', 'morning', 100]]);
    const other = await registerUser({ email: 'other@example.com' });

    const { body } = await getReport('2026-10-15', other.token);

    expect(body.daily.count).toBe(0);
  });

  test('rejects an invalid date with 400', async () => {
    const res = await getReport('2026-02-30');
    expect(res.status).toBe(400);
  });
});

describe('getReportRanges', () => {
  test('January uses December of the previous year', () => {
    expect(getReportRanges('2027-01-15').previousMonth).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });

  test('handles leap-year February', () => {
    expect(getReportRanges('2028-03-10').previousMonth.to).toBe('2028-02-29');
    expect(getReportRanges('2027-03-10').previousMonth.to).toBe('2027-02-28');
  });
});