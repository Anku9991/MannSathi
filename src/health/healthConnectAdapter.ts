/**
 * Android Health Connect adapter.
 *
 * Uses `react-native-health-connect` (v5), which is NOT bundled with Expo Go. The library is
 * loaded lazily inside try/catch (Metro treats it as an optional dependency), so the app still
 * runs without it and simply reports "unavailable". To enable it, see README → "Companion band".
 *
 * Only these read permissions are requested: HeartRate, RestingHeartRate,
 * HeartRateVariabilityRmssd, SleepSession. Nothing is written and nothing leaves the device.
 */
import { Platform } from 'react-native';
import type { HealthDataProvider, HrvSample, SleepSession, TimeRange } from './types';

// Minimal local types for the parts of the library we use (keeps the dependency optional).
type RecordType = 'HeartRate' | 'RestingHeartRate' | 'HeartRateVariabilityRmssd' | 'SleepSession';
interface HCModule {
  getSdkStatus(): Promise<number>;
  initialize(): Promise<boolean>;
  requestPermission(
    p: { accessType: 'read'; recordType: RecordType }[],
  ): Promise<{ recordType: string; accessType: string }[]>;
  readRecords(
    type: RecordType,
    opts: { timeRangeFilter: { operator: 'between'; startTime: string; endTime: string } },
  ): Promise<{ records: unknown[] }>;
}
const SDK_AVAILABLE = 3;
const SLEEP_STAGE_AWAKE = [1, 7]; // AWAKE, AWAKE_IN_BED
const RECORDS: RecordType[] = ['HeartRate', 'RestingHeartRate', 'HeartRateVariabilityRmssd', 'SleepSession'];

let mod: HCModule | null | undefined;
function lib(): HCModule | null {
  if (mod !== undefined) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = Platform.OS === 'android' ? (require('react-native-health-connect') as HCModule) : null;
  } catch {
    mod = null;
  }
  return mod;
}

let initialised = false;
async function ready(): Promise<HCModule | null> {
  const hc = lib();
  if (!hc) return null;
  try {
    if ((await hc.getSdkStatus()) !== SDK_AVAILABLE) return null;
    if (!initialised) initialised = await hc.initialize();
    return initialised ? hc : null;
  } catch {
    return null;
  }
}

async function read<T>(type: RecordType, range: TimeRange): Promise<T[]> {
  const hc = await ready();
  if (!hc) return [];
  const { records } = await hc.readRecords(type, {
    timeRangeFilter: { operator: 'between', startTime: range.start.toISOString(), endTime: range.end.toISOString() },
  });
  return records as T[];
}

const ms = (iso: string) => new Date(iso).getTime();

export const healthConnectAdapter: HealthDataProvider = {
  id: 'healthConnect',
  isDemo: false,
  isAvailable: async () => (await ready()) !== null,

  requestPermissions: async () => {
    const hc = await ready();
    if (!hc) return 'unavailable';
    try {
      const granted = await hc.requestPermission(RECORDS.map((recordType) => ({ accessType: 'read', recordType })));
      // HRV and sleep are the minimum needed for the band card.
      const has = (r: RecordType) => granted.some((g) => g.recordType === r && g.accessType === 'read');
      return has('HeartRateVariabilityRmssd') || has('SleepSession') || has('HeartRate') ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  },

  getHeartRate: async (range) =>
    (await read<{ samples: { time: string; beatsPerMinute: number }[] }>('HeartRate', range)).flatMap((r) =>
      r.samples.map((s) => ({ time: ms(s.time), bpm: s.beatsPerMinute })),
    ),

  getRestingHeartRate: async (range) =>
    (await read<{ time: string; beatsPerMinute: number }>('RestingHeartRate', range)).map((r) => ({
      time: ms(r.time),
      bpm: r.beatsPerMinute,
    })),

  getHrv: async (range) =>
    (
      await read<{ time: string; heartRateVariabilityMillis: number }>('HeartRateVariabilityRmssd', range)
    ).map<HrvSample>((r) => ({ time: ms(r.time), ms: r.heartRateVariabilityMillis, method: 'rmssd' })),

  getSleep: async (range) =>
    (
      await read<{
        startTime: string;
        endTime: string;
        stages?: { startTime: string; endTime: string; stage: number }[];
      }>('SleepSession', range)
    ).map<SleepSession>((r) => {
      const start = ms(r.startTime);
      const end = ms(r.endTime);
      const awake = (r.stages ?? [])
        .filter((s) => SLEEP_STAGE_AWAKE.includes(s.stage))
        .reduce((sum, s) => sum + (ms(s.endTime) - ms(s.startTime)), 0);
      return { start, end, asleepMinutes: Math.round((end - start - awake) / 60_000) };
    }),
};
