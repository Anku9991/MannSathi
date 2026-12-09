/**
 * Band stress level: calm / moderate / high, estimated from heart-rate variability (HRV).
 *
 * HRV differs hugely between people, so we never compare against population "norms". Instead
 * we compare the last few hours with the person's own baseline (median of their daily
 * averages over the past two weeks). Lower-than-usual HRV often goes with stress or tiredness.
 *
 * This is a wellbeing hint, not a diagnosis or a medical measurement. The UI says so.
 */
import type { HrvSample } from '@/health/types';

export type StressLevel = 'calm' | 'moderate' | 'high';

export interface StressEstimate {
  level: StressLevel;
  recentMs: number;
  baselineMs: number;
  /** recent / baseline */
  ratio: number;
}

const HOUR = 3_600_000;
export const RECENT_WINDOW_HOURS = 6;
export const BASELINE_DAYS = 14;
export const MIN_BASELINE_DAYS = 4;
/** Ratio thresholds: at or above CALM → calm; at or above MODERATE → moderate; below → high */
export const CALM_RATIO = 0.9;
export const MODERATE_RATIO = 0.75;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function levelForRatio(ratio: number): StressLevel {
  if (ratio >= CALM_RATIO) return 'calm';
  if (ratio >= MODERATE_RATIO) return 'moderate';
  return 'high';
}

/**
 * Returns null when there isn't enough data: no HRV in the last few hours, or fewer than
 * MIN_BASELINE_DAYS days of history before that.
 */
export function estimateStress(samples: HrvSample[], now: number = Date.now()): StressEstimate | null {
  const valid = samples.filter((s) => s.ms > 0 && s.ms < 400 && s.time <= now);
  if (!valid.length) return null;
  // Only compare like with like (RMSSD vs SDNN) — use the method of the newest sample.
  const method = valid.reduce((a, b) => (b.time > a.time ? b : a)).method;
  const same = valid.filter((s) => s.method === method);

  const recentFrom = now - RECENT_WINDOW_HOURS * HOUR;
  const recent = same.filter((s) => s.time >= recentFrom);
  if (!recent.length) return null;

  const baselineFrom = recentFrom - BASELINE_DAYS * 24 * HOUR;
  const byDay = new Map<number, number[]>();
  same
    .filter((s) => s.time >= baselineFrom && s.time < recentFrom)
    .forEach((s) => {
      const d = Math.floor((recentFrom - s.time) / (24 * HOUR));
      byDay.set(d, [...(byDay.get(d) ?? []), s.ms]);
    });
  if (byDay.size < MIN_BASELINE_DAYS) return null;

  const baselineMs = median([...byDay.values()].map(mean));
  const recentMs = mean(recent.map((s) => s.ms));
  const ratio = recentMs / baselineMs;
  return { level: levelForRatio(ratio), recentMs: Math.round(recentMs), baselineMs: Math.round(baselineMs), ratio };
}
