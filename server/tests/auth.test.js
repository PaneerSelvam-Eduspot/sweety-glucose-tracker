const { request, app, db, resetDb, registerUser, authHeader } = require('./helpers');

beforeEach(resetDb);
afterAll(() => db.pool.end());

describe('POST /api/auth/register', () => {
  test('creates a user and returns a token without the password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('asha@example.com');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('stores a bcrypt hash, never the plain password', async () => {
    await registerUser();
    const { rows } = await db.query('SELECT password_hash FROM users');

    expect(rows[0].password_hash).not.toBe('password123');
    expect(rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('rejects a duplicate email with 409', async () => {
    await registerUser();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'TEST@example.com', password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body.errors.email).toBe('This email is already registered.');
  });

  test('rejects invalid input with 400 and field errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors)).toEqual(['name', 'email', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  test('logs in with correct credentials', async () => {
    await registerUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('gives the same 401 message for a wrong password and an unknown email', async () => {
    await registerUser();
    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });

    expect(wrongPass.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPass.body.message).toBe(unknown.body.message);
  });
});

describe('auth middleware', () => {
  test('blocks requests without a token', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('blocks requests with a tampered token', async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .get('/api/readings')
      .set(authHeader(token + 'x'));
    expect(res.status).toBe(401);
  });
});