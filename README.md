# Sweety – Blood Glucose Tracker

A small web app where a diabetes patient records up to 4 blood glucose readings a day
(mg/dl) and views daily, month-to-date and previous-month reports.

**Stack:** React (Vite) · Node.js + Express · PostgreSQL (raw SQL with `pg`) · JWT + bcrypt · Jest + Supertest

## Prerequisites

- Node.js 18+
- Docker Desktop (for PostgreSQL), or a local PostgreSQL

## Installation

```bash
git clone https://github.com/PaneerSelvam-Eduspot/sweety-glucose-tracker
cd sweety

cd server && npm install
cd ../client && npm install
```

## Environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then set `JWT_SECRET` in `server/.env` to a long random string.
On Windows PowerShell use `copy` instead of `cp`.

## Database setup

PostgreSQL runs in Docker. From the repo root:

```bash
docker compose up -d
```

This starts Postgres on host port **5433** and runs `server/db/schema.sql` automatically
the first time (it creates the `users` and `readings` tables). If you change the schema,
reset with `docker compose down -v` and then `docker compose up -d`.

Create the separate test database (so tests never touch your data):

```bash
docker exec -it sweety-db psql -U sweety -d sweety -c "CREATE DATABASE sweety_test;"
docker exec -i sweety-db psql -U sweety -d sweety_test < server/db/schema.sql
```

On PowerShell, load the schema with:
`Get-Content server\db\schema.sql | docker exec -i sweety-db psql -U sweety -d sweety_test`

**Using a local PostgreSQL instead of Docker:** create databases `sweety` and `sweety_test`,
run `psql -d <db> -f server/db/schema.sql` on both, and change `DATABASE_URL` and
`TEST_DATABASE_URL` in `server/.env`.

## Seed demo data

```bash
cd server
npm run seed
```

Creates a demo user with about 140 readings over the last 45 days (safe to run repeatedly):

- Email: `demo@sweety.app`
- Password: `demo12345`

## Run

```bash
# terminal 1 – API on http://localhost:5000
cd server
npm run dev

# terminal 2 – web app on http://localhost:5173
cd client
npm run dev
```

## Run the tests

```bash
cd server
npm test
```

Tests use the separate `sweety_test` database and cover registration and login, password
hashing, the auth middleware, all reading validations, edit and delete, ownership between
users, and the report calculations (including the January and leap-year edge cases).

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account, returns a JWT |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/readings?date=YYYY-MM-DD` | List the user's readings (date optional) |
| POST | `/api/readings` | Add a reading |
| PUT | `/api/readings/:id` | Edit a reading |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports?date=YYYY-MM-DD` | Daily, month-to-date and previous-month reports |

All readings and reports routes require `Authorization: Bearer <token>`.

## Notes

### Assumptions

- **Validation order:** required, whole number 40–600, valid date, not in the future, valid slot, then
  duplicate slot, then 4-per-day limit.
- **Max 4 per day:** with only 4 slots and one reading per slot, the duplicate-slot rule always
  fires first, so the 4-per-day check is a defensive rule that can never trigger on its own.
  It is implemented and the message is in place.
- **Editing:** the duplicate check excludes the reading being edited. If the date changes,
  the new date is re-checked.
- **"Today"** is the server's local date. Dates are handled as `YYYY-MM-DD` strings (never
  timestamps) to avoid timezone bugs.
- **Monthly report** is the whole month before the selected date's month (selected 15 Oct gives
  1–30 Sep). January correctly maps to December of the previous year.
- **Reports for a future date** are accepted and show the empty state.
- **Password:** minimum 8 characters. Emails are lowercased and must be unique.
- **Ownership:** the user id always comes from the verified JWT, never from the request. Someone
  else's reading returns 404.
- **Average** is rounded to 1 decimal in SQL (`ROUND(AVG(value), 1)`).

### Design choices

- Raw SQL with `pg`. The report maths (`COUNT`, `MAX`, `MIN`, `AVG`) runs in PostgreSQL.
- Database constraints (`UNIQUE (user_id, reading_date, slot)`, `CHECK (value BETWEEN 40 AND 600)`)
  back up the API checks, including against race conditions.
- `app.js` (the Express app) is separate from `index.js` (`listen`), so tests run without a server.

### What I would improve with more time

- Rate limiting on login (`express-rate-limit`) and a refresh-token flow.
- Store the JWT in an `httpOnly` cookie instead of `localStorage` (safer against XSS).
- Email verification and stronger email validation.
- Let the client send its timezone so "today" is the user's, not the server's.
- Frontend tests (React Testing Library) for the reading form.
- Pagination on `GET /readings`, a chart of readings over the month, and a custom delete-confirm modal.
- Run the API in Docker too, and add CI.

### Bonus

- `docker-compose.yml` starts PostgreSQL.
