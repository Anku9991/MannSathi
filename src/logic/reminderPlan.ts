/**
 * Reminder plan: one-off notifications for the next few days at the chosen time, leaving
 * out today if the person has already checked in (or the time has passed). The plan is
 * rebuilt whenever the app opens or a check-in is saved, so it keeps rolling forward;
 * if the app isn't opened for a while, reminders stop quietly instead of nagging.
 */
export const REMINDER_DAYS_AHEAD = 14;

export function reminderDates(
  hour: number,
  minute: number,
  now: Date,
  checkedInToday: boolean,
  days = REMINDER_DAYS_AHEAD,
): Date[] {
  const out: Date[] = [];
  for (let i = 0; out.length < days && i <= days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0, 0);
    if (i === 0 && (checkedInToday || d.getTime() <= now.getTime() + 30_000)) continue;
    out.push(d);
  }
  return out;
}
