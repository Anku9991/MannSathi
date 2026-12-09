import { estimateStress, levelForRatio } from '@/logic/stress';
import { groupSleep } from '@/health/healthKitAdapter';
import { mockProvider } from '@/health/mockProvider';
import type { HrvSample } from '@/health/types';

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

const HOUR = 3_600_000;
const NOW = new Date(2026, 11, 8, 15, 0).getTime();

/** hourly samples for `days` days before the recent window, at `base` ms, then recent at `recent` */
function series(base: number, recent: number, days = 10, method: HrvSample['method'] = 'rmssd'): HrvSample[] {
  const out: HrvSample[] = [];
  for (let h = days * 24 + 6; h > 6; h--) out.push({ time: NOW - h * HOUR, ms: base + ((h % 5) - 2), method });
  for (let h = 5; h >= 0; h--) out.push({ time: NOW - h * HOUR, ms: recent, method });
  return out;
}

describe('stress estimate from HRV', () => {
  it('thresholds', () => {
    expect(levelForRatio(1.1)).toBe('calm');
    expect(levelForRatio(0.9)).toBe('calm');
    expect(levelForRatio(0.8)).toBe('moderate');
    expect(levelForRatio(0.6)).toBe('high');
  });

  it('compares recent HRV with the person’s own baseline', () => {
    expect(estimateStress(series(50, 52), NOW)?.level).toBe('calm');
    expect(estimateStress(series(50, 41), NOW)?.level).toBe('moderate');
    expect(estimateStress(series(50, 30), NOW)?.level).toBe('high');
    // Same ratio, very different absolute HRV → same answer (no population norms)
    expect(estimateStress(series(25, 15), NOW)?.level).toBe('high');
    expect(estimateStress(series(90, 88), NOW)?.level).toBe('calm');
  });

  it('needs enough history and a recent reading', () => {
    expect(estimateStress([], NOW)).toBeNull();
    expect(estimateStress(series(50, 50, 2), NOW)).toBeNull();
    const old = series(50, 50).filter((s) => s.time < NOW - 7 * HOUR);
    expect(estimateStress(old, NOW)).toBeNull();
  });

  it('ignores impossible values and never mixes RMSSD with SDNN', () => {
    const s = series(50, 30);
    s.push({ time: NOW - HOUR, ms: 0, method: 'rmssd' }, { time: NOW - 2 * HOUR, ms: 9999, method: 'rmssd' });
    expect(estimateStress(s, NOW)?.level).toBe('high');
    // An older SDNN history must not be used as the baseline for new RMSSD readings
    const mixed = [...series(120, 120, 10, 'sdnn').filter((x) => x.time < NOW - 7 * HOUR), ...series(50, 50).slice(-6)];
    expect(estimateStress(mixed, NOW)).toBeNull();
  });
});

describe('HealthKit sleep grouping', () => {
  it('merges segments less than an hour apart into one night and counts asleep time only', () => {
    const t0 = NOW;
    const nights = groupSleep([
      [t0, t0 + 2 * HOUR],
      [t0 + 2.25 * HOUR, t0 + 5 * HOUR],
      [t0 + 4 * HOUR, t0 + 4.5 * HOUR], // overlapping duplicate source
      [t0 + 20 * HOUR, t0 + 21 * HOUR],
    ]);
    expect(nights).toHaveLength(2);
    expect(nights[0]!.asleepMinutes).toBe(120 + 165);
    expect(nights[0]!.end).toBe(t0 + 5 * HOUR);
  });
});

describe('demo provider', () => {
  const range = { start: new Date(NOW - 14 * 24 * HOUR), end: new Date(NOW) };
  beforeAll(() => jest.useFakeTimers({ now: NOW }));
  afterAll(() => jest.useRealTimers());

  it('is labelled as demo and deterministic', async () => {
    expect(mockProvider.isDemo).toBe(true);
    expect(await mockProvider.getHrv(range)).toEqual(await mockProvider.getHrv(range));
  });

  it('produces realistic values and enough data for a stress estimate', async () => {
    const hrv = await mockProvider.getHrv(range);
    hrv.forEach((s) => expect(s.ms).toBeGreaterThan(15));
    hrv.forEach((s) => expect(s.ms).toBeLessThan(90));
    expect(estimateStress(hrv, NOW)).not.toBeNull();
    const sleep = await mockProvider.getSleep(range);
    expect(sleep.length).toBeGreaterThanOrEqual(13);
    sleep.forEach((s) => {
      expect(s.asleepMinutes).toBeGreaterThan(4 * 60);
      expect(s.asleepMinutes).toBeLessThan(9.5 * 60);
      expect(s.end).toBeLessThanOrEqual(NOW);
    });
    const rhr = await mockProvider.getRestingHeartRate(range);
    rhr.forEach((s) => expect(s.bpm).toBeGreaterThan(50));
  });
});
