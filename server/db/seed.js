const bcrypt = require('bcrypt');
const db = require('../src/config/db');

const DEMO = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'demo12345' };
const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const DAYS_BACK = 45;

function pad(n) {
  return String(n).padStart(2, '0');
}

function dateString(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function sampleValue(dayIndex, slotIndex) {
  const base = [95, 150, 135, 140][slotIndex];
  const wobble = ((dayIndex * 7 + slotIndex * 13) % 31) - 15;
  return base + wobble;
}

async function seed() {
  await db.query('DELETE FROM users WHERE email = $1', [DEMO.email]);

  const hash = await bcrypt.hash(DEMO.password, 10);
  const { rows } = await db.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [DEMO.name, DEMO.email, hash]
  );
  const userId = rows[0].id;

  let count = 0;
  for (let i = 0; i < DAYS_BACK; i++) {
    for (let s = 0; s < SLOTS.length; s++) {
      if ((i + s) % 5 === 0) continue;
      await db.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, dateString(i), SLOTS[s], sampleValue(i, s)]
      );
      count++;
    }
  }

  console.log(`Seeded ${DEMO.email} with ${count} readings.`);
  console.log(`Log in with: ${DEMO.email} / ${DEMO.password}`);
}

seed()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.pool.end());