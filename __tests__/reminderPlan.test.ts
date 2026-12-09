import { REMINDER_DAYS_AHEAD, reminderDates } from '@/logic/reminderPlan';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

describe('reminder plan', () => {
  it('schedules today when the time is still ahead and no check-in yet', () => {
    const dates = reminderDates(20, 30, at(8, 9), false);
    expect(dates).toHaveLength(REMINDER_DAYS_AHEAD);
    expect(dates[0]).toEqual(at(8, 20, 30));
    expect(dates[1]).toEqual(at(9, 20, 30));
  });

  it('skips today after a check-in', () => {
    const dates = reminderDates(20, 30, at(8, 9), true);
    expect(dates[0]).toEqual(at(9, 20, 30));
    expect(dates).toHaveLength(REMINDER_DAYS_AHEAD);
  });

  it('skips today when the time has passed', () => {
    expect(reminderDates(8, 0, at(8, 9), false)[0]).toEqual(at(9, 8));
  });

  it('keeps local wall-clock time across month ends', () => {
    const dates = reminderDates(7, 15, new Date(2026, 11, 30, 10), false);
    expect(dates[1]).toEqual(new Date(2027, 0, 1, 7, 15));
    dates.forEach((d) => expect([d.getHours(), d.getMinutes()]).toEqual([7, 15]));
  });
});
