export const SLOTS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export function slotLabel(value) {
  return SLOTS.find((s) => s.value === value)?.label ?? value;
}

export function todayString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(str) {
  const [y, m, d] = str.split('-').map(Number);
  return { y, d, month: MONTHS[m - 1] };
}

export function formatRange(from, to) {
  const a = parts(from);
  const b = parts(to);
  if (from === to) return `${b.d} ${b.month} ${b.y}`;
  return `${a.d} ${a.month} – ${b.d} ${b.month} ${b.y}`;
}