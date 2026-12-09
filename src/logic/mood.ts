/**
 * Mood logic: turns a check-in into a supportive "tone" and a list of suggested actions.
 * Pure functions only — no UI, no storage — so it is easy to test and review.
 * Nothing here diagnoses anything; it only decides which supportive message and actions to show.
 */
import type { MoodLevel } from '@/components/MoodFace';

export type Sleep = 'poor' | 'okay' | 'good';
export type StressLevel = 1 | 2 | 3 | 4 | 5;

export interface CheckIn {
  id: string;
  createdAt: number;
  /** Local calendar day, "YYYY-MM-DD" */
  day: string;
  mood: MoodLevel;
  sleep: Sleep;
  stress: StressLevel;
  note?: string;
  voiceNoteId?: string;
  voiceNoteMs?: number;
  /** The note contained words about self-harm, so the support screen was shown. */
  safetyShown?: boolean;
}

export type Tone = 'heavy' | 'low' | 'stressed' | 'tired' | 'okay' | 'good' | 'great';

export type ActionId =
  'talk' | 'breathe' | 'sleepSounds' | 'calmSounds' | 'journal' | 'movement' | 'connect' | 'gratitude' | 'rest';

export interface Assessment {
  tone: Tone;
  lowMood: boolean;
  highStress: boolean;
  poorSleep: boolean;
  /** Show "Talk to a counsellor" prominently (low mood or stress 4+). */
  suggestCounsellor: boolean;
  /** Suggested actions, most relevant first (max 4). */
  actions: ActionId[];
}

export const isLowMood = (mood: number) => mood <= 2;
export const isHighStress = (stress: number) => stress >= 4;

export function assessCheckIn(c: Pick<CheckIn, 'mood' | 'sleep' | 'stress'>): Assessment {
  const lowMood = isLowMood(c.mood);
  const highStress = isHighStress(c.stress);
  const poorSleep = c.sleep === 'poor';

  let tone: Tone;
  if (lowMood && highStress) tone = 'heavy';
  else if (lowMood) tone = 'low';
  else if (highStress) tone = 'stressed';
  else if (poorSleep && c.mood <= 3) tone = 'tired';
  else if (c.mood === 3) tone = 'okay';
  else if (c.mood === 5 && c.stress <= 2) tone = 'great';
  else tone = 'good';

  const actions: ActionId[] = [];
  const add = (a: ActionId) => {
    if (!actions.includes(a)) actions.push(a);
  };
  const suggestCounsellor = lowMood || highStress;
  if (suggestCounsellor) add('talk');
  if (c.stress >= 3) add('breathe');
  if (poorSleep) add('sleepSounds');
  if (lowMood) add('connect');
  if (c.stress >= 3) add('calmSounds');
  if (poorSleep) add('rest');
  if (c.mood === 3) add('movement');
  if (c.mood === 3) add('journal');
  if (c.mood >= 4) add('gratitude');
  if (c.mood >= 4) add('movement');
  add('breathe');

  return { tone, lowMood, highStress, poorSleep, suggestCounsellor, actions: actions.slice(0, 4) };
}

/** Day key helpers operate on "YYYY-MM-DD" strings in local time. */
export function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const dt = new Date(y, m - 1, d - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/**
 * Consecutive days with at least one check-in, ending today — or yesterday, so a streak
 * isn't shown as broken before the user has had a chance to check in today.
 */
export function currentStreak(days: Iterable<string>, today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : previousDay(today);
  let n = 0;
  while (set.has(cursor)) {
    n += 1;
    cursor = previousDay(cursor);
  }
  return n;
}

/** The last check-in of each day (people may check in more than once). */
export function latestPerDay(checkins: CheckIn[]): Map<string, CheckIn> {
  const map = new Map<string, CheckIn>();
  for (const c of [...checkins].sort((a, b) => a.createdAt - b.createdAt)) map.set(c.day, c);
  return map;
}
