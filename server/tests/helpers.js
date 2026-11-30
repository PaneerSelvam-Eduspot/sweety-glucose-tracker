const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

async function resetDb() {
  await db.query('TRUNCATE users RESTART IDENTITY CASCADE');
}

async function registerUser(overrides = {}) {
  const body = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user };
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

module.exports = { request, app, db, resetDb, registerUser, authHeader };