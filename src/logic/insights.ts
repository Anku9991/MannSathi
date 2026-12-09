/**
 * Insights: turns check-in and calm-minute history into chart series, averages and gentle
 * patterns. Pure functions only. Patterns describe what the person's own data shows; they
 * are never medical conclusions, and need a minimum amount of data before they appear.
 */
import { isLowMood, latestPerDay, previousDay, type CheckIn, type Sleep } from './mood';

export interface DayPoint {
  day: string;
  mood: number | null;
  sleep: Sleep | null;
  stress: number | null;
}

export const SLEEP_SCORE: Record<Sleep, number> = { poor: 1, okay: 2, good: 3 };

/** Last `days` calendar days ending today, oldest first. */
export function dayRange(today: string, days: number): string[] {
  const out: string[] = [today];
  while (out.length < days) out.unshift(previousDay(out[0]!));
  return out;
}

export function dailySeries(checkins: CheckIn[], today: string, days: number): DayPoint[] {
  const byDay = latestPerDay(checkins);
  return dayRange(today, days).map((day) => {
    const c = byDay.get(day);
    return { day, mood: c?.mood ?? null, sleep: c?.sleep ?? null, stress: c?.stress ?? null };
  });
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export interface Summary {
  checkinDays: number;
  avgMood: number | null;
  avgStress: number | null;
  sleepCounts: Record<Sleep, number>;
  /** Most common sleep answer, ties → the better one is NOT preferred; we report the worse to stay honest */
  typicalSleep: Sleep | null;
}

export function summarise(series: DayPoint[]): Summary {
  const withData = series.filter((p) => p.mood !== null);
  const sleepCounts: Record<Sleep, number> = { poor: 0, okay: 0, good: 0 };
  withData.forEach((p) => p.sleep && (sleepCounts[p.sleep] += 1));
  const order: Sleep[] = ['poor', 'okay', 'good'];
  const max = Math.max(...order.map((s) => sleepCounts[s]));
  return {
    checkinDays: withData.length,
    avgMood: mean(withData.map((p) => p.mood!)),
    avgStress: mean(withData.map((p) => p.stress!)),
    sleepCounts,
    typicalSleep: max > 0 ? order.find((s) => sleepCounts[s] === max)! : null,
  };
}

/** Nearest mood level for an average, for showing a face and a word. */
export const moodLevelOf = (avg: number) => Math.min(5, Math.max(1, Math.round(avg))) as 1 | 2 | 3 | 4 | 5;

/**
 * Low-mood run: consecutive calendar days with a low mood (1–2), counting back from the most
 * recent check-in day — which must be today or yesterday so an old run doesn't keep alerting.
 * A day without a check-in ends the run.
 */
export function lowMoodRun(checkins: CheckIn[], today: string): number {
  const byDay = latestPerDay(checkins);
  let cursor = byDay.has(today) ? today : previousDay(today);
  let run = 0;
  while (true) {
    const c = byDay.get(cursor);
    if (!c || !isLowMood(c.mood)) break;
    run += 1;
    cursor = previousDay(cursor);
  }
  return run;
}

export const LOW_MOOD_ALERT_DAYS = 3;
export const shouldShowLowMoodAlert = (checkins: CheckIn[], today: string) =>
  lowMoodRun(checkins, today) >= LOW_MOOD_ALERT_DAYS;

/** Calm minutes per day (breathing + sounds) for the same day range. */
export function calmMinutesSeries(
  sessions: { day: string; seconds: number }[],
  today: string,
  days: number,
): { day: string; minutes: number }[] {
  const totals = new Map<string, number>();
  sessions.forEach((s) => totals.set(s.day, (totals.get(s.day) ?? 0) + s.seconds));
  return dayRange(today, days).map((day) => ({ day, minutes: Math.round((totals.get(day) ?? 0) / 60) }));
}

// ───────────────────────── patterns ─────────────────────────

export type PatternId =
  'lowMoodAfterPoorSleep' | 'betterMoodAfterGoodSleep' | 'stressLowersMood' | 'calmDaysBetter' | 'hardWeekday';

export interface Pattern {
  id: PatternId;
  /** values used to fill the message, e.g. a percentage or a weekday index */
  values: Record<string, number>;
}

export const MIN_DAYS_FOR_PATTERNS = 5;
const MIN_GROUP = 3;

/**
 * Finds gentle, well-supported patterns. Each needs at least MIN_GROUP days on both sides of a
 * comparison, and a clear difference, so a couple of unusual days never produce a "pattern".
 */
export function findPatterns(series: DayPoint[], calmDays: Set<string> = new Set()): Pattern[] {
  const days = series.filter((p) => p.mood !== null) as (DayPoint & { mood: number; sleep: Sleep; stress: number })[];
  if (days.length < MIN_DAYS_FOR_PATTERNS) return [];
  const out: Pattern[] = [];
  const split = <T>(xs: T[], pred: (x: T) => boolean) => [xs.filter(pred), xs.filter((x) => !pred(x))] as const;
  const lowShare = (xs: typeof days) => xs.filter((d) => isLowMood(d.mood)).length / (xs.length || 1);
  const avgMood = (xs: typeof days) => mean(xs.map((d) => d.mood)) ?? 0;

  // 1. Low mood often follows poor sleep (same-day answer: "how did you sleep last night")
  {
    const [poor, rest] = split(days, (d) => d.sleep === 'poor');
    if (poor.length >= MIN_GROUP && rest.length >= MIN_GROUP) {
      const a = lowShare(poor);
      const b = lowShare(rest);
      if (a >= 0.5 && a - b >= 0.25)
        out.push({ id: 'lowMoodAfterPoorSleep', values: { percent: Math.round(a * 100) } });
    }
  }
  // 2. Mood is better after good sleep
  {
    const [good, rest] = split(days, (d) => d.sleep === 'good');
    if (good.length >= MIN_GROUP && rest.length >= MIN_GROUP && avgMood(good) - avgMood(rest) >= 0.7)
      out.push({ id: 'betterMoodAfterGoodSleep', values: {} });
  }
  // 3. High-stress days come with lower mood
  {
    const [high, rest] = split(days, (d) => d.stress >= 4);
    if (high.length >= MIN_GROUP && rest.length >= MIN_GROUP && avgMood(rest) - avgMood(high) >= 0.8)
      out.push({ id: 'stressLowersMood', values: {} });
  }
  // 4. Days with breathing or sounds tend to feel better
  {
    const [calm, rest] = split(days, (d) => calmDays.has(d.day));
    if (calm.length >= MIN_GROUP && rest.length >= MIN_GROUP && avgMood(calm) - avgMood(rest) >= 0.5)
      out.push({ id: 'calmDaysBetter', values: {} });
  }
  // 5. One weekday is often harder (needs two weeks of data and 2+ of that weekday)
  if (days.length >= 14) {
    const byWeekday = new Map<number, number[]>();
    days.forEach((d) => {
      const [y, m, dd] = d.day.split('-').map(Number) as [number, number, number];
      const wd = new Date(y, m - 1, dd).getDay();
      byWeekday.set(wd, [...(byWeekday.get(wd) ?? []), d.mood]);
    });
    const overall = avgMood(days);
    let worst: { wd: number; avg: number } | null = null;
    byWeekday.forEach((moods, wd) => {
      if (moods.length < 2) return;
      const a = mean(moods)!;
      if (!worst || a < worst.avg) worst = { wd, avg: a };
    });
    const w = worst as { wd: number; avg: number } | null;
    if (w && overall - w.avg >= 1) out.push({ id: 'hardWeekday', values: { weekday: w.wd } });
  }
  return out;
}
