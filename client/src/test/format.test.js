import { dueLabel, daysUntil } from '../utils/format';

const DAY = 86400000;

describe('dueLabel', () => {
  it('describes future, today and past due dates', () => {
    expect(dueLabel(new Date(Date.now() + 3 * DAY))).toBe('due in 3 days');
    expect(dueLabel(new Date(Date.now() + DAY))).toBe('due in 1 day');
    expect(dueLabel(new Date())).toBe('due today');
    expect(dueLabel(new Date(Date.now() - DAY))).toBe('1 day overdue');
    expect(dueLabel(new Date(Date.now() - 4 * DAY))).toBe('4 days overdue');
  });

  it('counts calendar days, not 24h blocks', () => {
    const lateTonight = new Date();
    lateTonight.setHours(23, 59, 0, 0);
    expect(daysUntil(lateTonight)).toBe(0);
  });
});
