const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDate = (d) => (d ? dateFmt.format(new Date(d)) : '—');

export function daysUntil(date) {
  const ms = new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.round(ms / 86400000);
}

export function dueLabel(date) {
  const d = daysUntil(date);
  if (d < 0) return `${-d} day${d === -1 ? '' : 's'} overdue`;
  if (d === 0) return 'due today';
  return `due in ${d} day${d === 1 ? '' : 's'}`;
}

// yyyy-mm-dd for <input type="date">
export const toInputDate = (date) => new Date(date).toISOString().slice(0, 10);

export const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
