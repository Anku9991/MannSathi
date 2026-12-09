/**
 * Demo band: deterministic, realistic-looking data so every band screen can be tried without
 * a device. Values are seeded from the calendar day, so they stay the same across reloads.
 * The UI always shows a "Demo data" badge for this provider.
 */
import type { HealthDataProvider, HeartRateSample, HrvSample, SleepSession, TimeRange } from './types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Small deterministic PRNG (mulberry32) */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dayIndex = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60_000) / DAY);
const localMidnight = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** A per-day "how rested is the body" factor in roughly [-1, 1] */
function dayFactor(day: number) {
  const r = rng(day * 7919);
  return Math.sin(day / 3.1) * 0.6 + (r() - 0.5) * 0.8;
}

function hrvAt(time: number): number {
  const day = dayIndex(time);
  const r = rng(Math.floor(time / (30 * 60_000)));
  const hour = new Date(time).getHours();
  const circadian = hour >= 1 && hour <= 6 ? 8 : hour >= 13 && hour <= 18 ? -5 : 0;
  return Math.round(44 + dayFactor(day) * 9 + circadian + (r() - 0.5) * 8);
}

function bpmAt(time: number): number {
  const r = rng(Math.floor(time / (10 * 60_000)) + 17);
  const hour = new Date(time).getHours();
  const base = hour >= 0 && hour < 6 ? 56 : hour < 9 ? 66 : hour < 21 ? 74 : 64;
  return Math.round(base - dayFactor(dayIndex(time)) * 3 + (r() - 0.5) * 10);
}

function steps(range: TimeRange, everyMs: number): number[] {
  const out: number[] = [];
  const start = Math.ceil(range.start.getTime() / everyMs) * everyMs;
  const end = Math.min(range.end.getTime(), Date.now());
  for (let t = start; t <= end; t += everyMs) out.push(t);
  return out;
}

export const mockProvider: HealthDataProvider = {
  id: 'demo',
  isDemo: true,
  isAvailable: async () => true,
  requestPermissions: async () => 'granted',

  getHeartRate: async (range) => steps(range, 10 * 60_000).map<HeartRateSample>((time) => ({ time, bpm: bpmAt(time) })),

  getRestingHeartRate: async (range) =>
    steps(range, DAY).map<HeartRateSample>((t) => {
      const time = localMidnight(t) + 6 * HOUR;
      return { time, bpm: Math.round(61 - dayFactor(dayIndex(time)) * 3) };
    }),

  getHrv: async (range) => steps(range, HOUR).map<HrvSample>((time) => ({ time, ms: hrvAt(time), method: 'rmssd' })),

  getSleep: async (range) => {
    const out: SleepSession[] = [];
    const first = localMidnight(range.start.getTime());
    for (let mid = first; mid <= range.end.getTime() + DAY; mid += DAY) {
      const day = dayIndex(mid + HOUR);
      const r = rng(day * 31 + 5);
      const start = mid - HOUR * (1 + r() * 1.5); // 22:30 – 23:00 the evening before
      const length = (6.6 + dayFactor(day) * 0.9 + (r() - 0.5) * 0.6) * HOUR;
      const end = start + length;
      if (end > Date.now() || end < range.start.getTime() || start > range.end.getTime()) continue;
      out.push({ start, end, asleepMinutes: Math.round((length / 60_000) * (0.9 + r() * 0.06)) });
    }
    return out;
  },
};
