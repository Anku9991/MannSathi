/**
 * Apple HealthKit adapter.
 *
 * Uses `@kingstinct/react-native-healthkit` (v16, needs react-native-nitro-modules), which is
 * NOT bundled with Expo Go. Loaded lazily inside try/catch so the app runs without it and
 * reports "unavailable". To enable it, see README → "Companion band".
 *
 * Read-only access to heart rate, resting heart rate, HRV (SDNN) and sleep analysis.
 * iOS never tells apps whether read access was denied, so "granted" here means "asked".
 */
import { Platform } from 'react-native';
import type { HealthDataProvider, HrvSample, SleepSession, TimeRange } from './types';

const HR = 'HKQuantityTypeIdentifierHeartRate';
const RESTING = 'HKQuantityTypeIdentifierRestingHeartRate';
const HRV = 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN';
const SLEEP = 'HKCategoryTypeIdentifierSleepAnalysis';
/** HKCategoryValueSleepAnalysis: 0 inBed, 1 asleepUnspecified, 2 awake, 3 core, 4 deep, 5 REM */
const ASLEEP_VALUES = [1, 3, 4, 5];

interface Sample {
  startDate: Date | string;
  endDate: Date | string;
  quantity?: number;
  value?: number;
}
interface HKModule {
  isHealthDataAvailable(): boolean;
  requestAuthorization(req: { toRead?: readonly string[]; toShare?: readonly string[] }): Promise<boolean>;
  queryQuantitySamples(
    id: string,
    opts: { limit: number; unit?: string; ascending?: boolean; filter?: { date: { startDate: Date; endDate: Date } } },
  ): Promise<readonly Sample[]>;
  queryCategorySamples(
    id: string,
    opts: { limit: number; ascending?: boolean; filter?: { date: { startDate: Date; endDate: Date } } },
  ): Promise<readonly Sample[]>;
}

let mod: HKModule | null | undefined;
function lib(): HKModule | null {
  if (mod !== undefined) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = Platform.OS === 'ios' ? (require('@kingstinct/react-native-healthkit') as HKModule) : null;
    if (mod && !mod.isHealthDataAvailable()) mod = null;
  } catch {
    mod = null;
  }
  return mod;
}

const t = (d: Date | string) => new Date(d).getTime();
const filter = (range: TimeRange) => ({ date: { startDate: range.start, endDate: range.end } });

async function quantity(id: string, unit: string, range: TimeRange) {
  const hk = lib();
  if (!hk) return [];
  return hk.queryQuantitySamples(id, { limit: 0, unit, ascending: true, filter: filter(range) });
}

export const healthKitAdapter: HealthDataProvider = {
  id: 'healthKit',
  isDemo: false,
  isAvailable: async () => lib() !== null,

  requestPermissions: async () => {
    const hk = lib();
    if (!hk) return 'unavailable';
    try {
      await hk.requestAuthorization({ toRead: [HR, RESTING, HRV, SLEEP] });
      return 'granted';
    } catch {
      return 'denied';
    }
  },

  getHeartRate: async (range) =>
    (await quantity(HR, 'count/min', range)).map((s) => ({ time: t(s.startDate), bpm: Math.round(s.quantity ?? 0) })),

  getRestingHeartRate: async (range) =>
    (await quantity(RESTING, 'count/min', range)).map((s) => ({
      time: t(s.startDate),
      bpm: Math.round(s.quantity ?? 0),
    })),

  getHrv: async (range) =>
    (await quantity(HRV, 'ms', range)).map<HrvSample>((s) => ({
      time: t(s.startDate),
      ms: s.quantity ?? 0,
      method: 'sdnn',
    })),

  getSleep: async (range) => {
    const hk = lib();
    if (!hk) return [];
    const samples = await hk.queryCategorySamples(SLEEP, { limit: 0, ascending: true, filter: filter(range) });
    return groupSleep(
      samples.filter((s) => ASLEEP_VALUES.includes(s.value ?? -1)).map((s) => [t(s.startDate), t(s.endDate)]),
    );
  },
};

/** HealthKit returns many small asleep segments; merge those less than 1 hour apart into nights. */
export function groupSleep(segments: [number, number][]): SleepSession[] {
  const sorted = [...segments].sort((a, b) => a[0] - b[0]);
  const out: SleepSession[] = [];
  for (const [s, e] of sorted) {
    const last = out[out.length - 1];
    if (last && s - last.end < 3_600_000) {
      last.asleepMinutes += Math.max(0, Math.round((e - Math.max(s, last.end)) / 60_000));
      last.end = Math.max(last.end, e);
    } else out.push({ start: s, end: e, asleepMinutes: Math.round((e - s) / 60_000) });
  }
  return out;
}
