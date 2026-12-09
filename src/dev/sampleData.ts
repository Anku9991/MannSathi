/**
 * Developer-only sample data (the Settings button only exists in __DEV__ builds).
 * Writes realistic past check-ins and calm sessions through the normal encrypted storage,
 * so Insights, patterns and the low-mood alert can be tried without waiting 30 days.
 */
import * as Crypto from 'expo-crypto';
import type { MoodLevel } from '@/components/MoodFace';
import type { CheckIn, Sleep, StressLevel } from '@/logic/mood';
import { putRecord } from '@/storage/db';
import { useCalm, type CalmSession } from '@/store/calm';
import { useCheckins } from '@/store/checkins';
import { dayKey } from '@/utils/time';

const DAY = 86_400_000;

function rng(seed: number) {
  let a = seed;
  return () => (a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

/** 30 days ending yesterday, with a few skipped days and believable links between answers. */
export async function seedSampleCheckins() {
  const r = rng(42);
  const now = Date.now();
  for (let back = 30; back >= 1; back--) {
    if (r() < 0.15) continue; // skipped day
    const at = now - back * DAY;
    const sleep: Sleep = r() < 0.25 ? 'poor' : r() < 0.55 ? 'okay' : 'good';
    const stress = Math.min(
      5,
      Math.max(1, Math.round(2.5 + (sleep === 'poor' ? 1.2 : 0) + (r() - 0.5) * 2)),
    ) as StressLevel;
    const calmDay = r() < 0.45;
    const base = sleep === 'good' ? 4 : sleep === 'okay' ? 3.4 : 2.2;
    const mood = Math.min(
      5,
      Math.max(1, Math.round(base - (stress - 3) * 0.5 + (calmDay ? 0.4 : 0) + (r() - 0.5))),
    ) as MoodLevel;
    const c: CheckIn = { id: Crypto.randomUUID(), createdAt: at, day: dayKey(at), mood, sleep, stress };
    await putRecord('checkin', c.id, c.createdAt, c);
    if (calmDay) {
      const s: CalmSession = {
        id: Crypto.randomUUID(),
        createdAt: at + 3_600_000,
        day: dayKey(at),
        kind: r() < 0.5 ? 'breathing' : 'sounds',
        seconds: Math.round(60 * (2 + r() * 14)),
      };
      await putRecord('calm', s.id, s.createdAt, s);
    }
  }
  await Promise.all([useCheckins.getState().load(), useCalm.getState().load()]);
}

/** Today, yesterday and the day before as low-mood days — shows the 3-day alert. */
export async function seedLowMoodRun() {
  const now = Date.now();
  for (let back = 2; back >= 0; back--) {
    // a little later than any sample check-in that day, so it is the day's latest answer
    const at = back === 0 ? now : now - back * DAY + 60_000;
    const c: CheckIn = { id: Crypto.randomUUID(), createdAt: at, day: dayKey(at), mood: 2, sleep: 'poor', stress: 4 };
    await putRecord('checkin', c.id, c.createdAt, c);
  }
  await useCheckins.getState().load();
}
