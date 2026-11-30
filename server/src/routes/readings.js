const express = require('express');
const db = require('../config/db');
const requireAuth = require('../middleware/auth');
const { isValidDateString } = require('../utils/dateRanges');
const { validateReading, duplicateSlotMessage } = require('../utils/validators');

const router = express.Router();

router.use(requireAuth);

const COLUMNS = `id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value`;

router.post('/', async (req, res) => {
  const errors = validateReading(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  const { reading_date, slot } = req.body;
  const value = Number(req.body.value);

  try {
    const existing = await db.query(
      'SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.userId, reading_date]
    );

    if (existing.rows.some((r) => r.slot === slot)) {
      return res.status(409).json({ errors: { slot: duplicateSlotMessage(slot) } });
    }
    if (existing.rows.length >= 4) {
      return res
        .status(409)
        .json({ errors: { reading_date: 'You can add only 4 readings per day.' } });
    }

    const result = await db.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNS}`,
      [req.userId, reading_date, slot, value]
    );
    return res.status(201).json({ reading: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ errors: { slot: duplicateSlotMessage(slot) } });
    }
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

router.get('/', async (req, res) => {
  const { date } = req.query;
  if (date !== undefined && !isValidDateString(date)) {
    return res.status(400).json({ errors: { date: 'Please select a valid date.' } });
  }

  try {
    const result = await db.query(
      `SELECT ${COLUMNS}
       FROM readings
       WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2::date)
       ORDER BY reading_date DESC, id DESC`,
      [req.userId, date ?? null]
    );
    return res.json({ readings: result.rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: 'Reading not found.' });

  const errors = validateReading(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  const { reading_date, slot } = req.body;
  const value = Number(req.body.value);

  try {
    const owned = await db.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    );
    if (owned.rows.length === 0) {
      return res.status(404).json({ message: 'Reading not found.' });
    }

    const others = await db.query(
      'SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
      [req.userId, reading_date, id]
    );

    if (others.rows.some((r) => r.slot === slot)) {
      return res.status(409).json({ errors: { slot: duplicateSlotMessage(slot) } });
    }
    if (others.rows.length >= 4) {
      return res
        .status(409)
        .json({ errors: { reading_date: 'You can add only 4 readings per day.' } });
    }

    const result = await db.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING ${COLUMNS}`,
      [reading_date, slot, value, id, req.userId]
    );
    return res.json({ reading: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ errors: { slot: duplicateSlotMessage(slot) } });
    }
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: 'Reading not found.' });

  try {
    const result = await db.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.userId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found.' });
    }
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

module.exports = router;