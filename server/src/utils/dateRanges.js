function pad(n) {
    return String(n).padStart(2, '0');
}

function todayString() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isValidDateString(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;

    const [y, m, d] = str.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));

    return (
        date.getUTCFullYear() === y &&
        date.getUTCMonth() === m - 1 &&
        date.getUTCDate() === d
    );
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getReportRanges(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);

  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  const prefix = `${prevYear}-${pad(prevMonth)}`;

  return {
    daily: { from: dateStr, to: dateStr },
    monthToDate: { from: `${y}-${pad(m)}-01`, to: dateStr },
    previousMonth: {
      from: `${prefix}-01`,
      to: `${prefix}-${pad(daysInMonth(prevYear, prevMonth))}`,
    },
  };
}

module.exports = { todayString, isValidDateString, getReportRanges };