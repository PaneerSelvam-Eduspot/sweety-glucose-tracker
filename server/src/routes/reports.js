const express = require('express');
const db = require('../config/db');
const requireAuth = require('../middleware/auth');
const { todayString, isValidDateString, getReportRanges } = require('../utils/dateRanges');

const router = express.Router();

router.use(requireAuth);

async function summarize(userId, { from, to }) {
  const result = await db.query(
    `SELECT COUNT(*)::int AS count,
            MAX(value) AS highest,
            MIN(value) AS lowest,
            ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  return { from, to, ...result.rows[0] };
}

router.get('/', async (req, res) => {
  const date = req.query.date ?? todayString();
  if (!isValidDateString(date)) {
    return res.status(400).json({ errors: { date: 'Please select a valid date.' } });
  }

  const ranges = getReportRanges(date);

  try {
    const [daily, monthToDate, previousMonth, list] = await Promise.all([
      summarize(req.userId, ranges.daily),
      summarize(req.userId, ranges.monthToDate),
      summarize(req.userId, ranges.previousMonth),
      db.query(
        `SELECT id, slot, value
         FROM readings
         WHERE user_id = $1 AND reading_date = $2
         ORDER BY CASE slot
           WHEN 'morning' THEN 1
           WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3
           ELSE 4
         END`,
        [req.userId, date]
      ),
    ]);

    return res.json({
      date,
      daily: { ...daily, readings: list.rows },
      monthToDate,
      previousMonth,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

module.exports = router;