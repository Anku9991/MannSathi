/**
 * Companion-band state. Readings are fetched on demand and kept in memory only — they are
 * never written to disk, so "Delete all my data" has nothing band-related to remove beyond
 * the chosen source (a setting).
 */
import { Platform } from 'react-native';
import { create } from 'zustand';
import { platformSource, providers, type HealthSourceId, type SleepSession } from '@/health';
import { estimateStress, type StressEstimate } from '@/logic/stress';
import { registerReset } from '@/storage/wipe';
import { useSettings } from '@/store/settings';
import { dayKey } from '@/utils/time';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const STALE_MS = 10 * 60_000;

export type BandStatus = 'off' | 'idle' | 'loading' | 'ready' | 'unavailable' | 'denied' | 'error';

export interface BandSnapshot {
  stress: StressEstimate | null;
  restingHr: number | null;
  latestHr: number | null;
  lastNight: SleepSession | null;
  /** Asleep minutes per night, keyed by the day the person woke up */
  sleepByDay: Record<string, number>;
  updatedAt: number;
}

interface HealthState {
  status: BandStatus;
  snapshot: BandSnapshot | null;
  refresh: (force?: boolean) => Promise<void>;
  /** Switch source; for a real platform source this runs the permission flow first. */
  connect: (source: HealthSourceId | 'none') => Promise<BandStatus>;
}

export const realSourceForDevice = () => platformSource(Platform.OS);

export const useHealth = create<HealthState>()((set, get) => ({
  status: 'idle',
  snapshot: null,

  refresh: async (force = false) => {
    const source = useSettings.getState().healthSource;
    if (source === 'none') return set({ status: 'off', snapshot: null });
    const { snapshot, status } = get();
    if (!force && status === 'loading') return;
    if (!force && snapshot && Date.now() - snapshot.updatedAt < STALE_MS && status === 'ready') return;
    const p = providers[source];
    set({ status: 'loading' });
    try {
      if (!(await p.isAvailable())) return set({ status: 'unavailable', snapshot: null });
      const now = new Date();
      const range = (days: number) => ({ start: new Date(now.getTime() - days * DAY), end: now });
      const [hrv, resting, hr, sleep] = await Promise.all([
        p.getHrv(range(15)),
        p.getRestingHeartRate(range(3)),
        p.getHeartRate({ start: new Date(now.getTime() - 2 * HOUR), end: now }),
        p.getSleep(range(31)),
      ]);
      const sleepByDay: Record<string, number> = {};
      sleep.forEach((s) => {
        const k = dayKey(s.end);
        sleepByDay[k] = (sleepByDay[k] ?? 0) + s.asleepMinutes;
      });
      const lastOf = <T extends { time: number }>(xs: T[]) =>
        xs.reduce<T | null>((a, b) => (!a || b.time > a.time ? b : a), null);
      const lastNight = sleep.reduce<SleepSession | null>((a, b) => (!a || b.end > a.end ? b : a), null);
      set({
        status: 'ready',
        snapshot: {
          stress: estimateStress(hrv, now.getTime()),
          restingHr: lastOf(resting)?.bpm ?? null,
          latestHr: lastOf(hr)?.bpm ?? null,
          lastNight: lastNight && now.getTime() - lastNight.end < 30 * HOUR ? lastNight : null,
          sleepByDay,
          updatedAt: Date.now(),
        },
      });
    } catch {
      set({ status: 'error' });
    }
  },

  connect: async (source) => {
    if (source === 'none') {
      useSettings.getState().update({ healthSource: 'none' });
      set({ status: 'off', snapshot: null });
      return 'off';
    }
    const p = providers[source];
    set({ status: 'loading' });
    const perm = (await p.isAvailable().catch(() => false))
      ? await p.requestPermissions().catch(() => 'denied' as const)
      : 'unavailable';
    if (perm !== 'granted') {
      // Keep showing the current source; the caller shows why the switch didn't happen.
      await get().refresh(true);
      return perm;
    }
    useSettings.getState().update({ healthSource: source });
    set({ snapshot: null });
    await get().refresh(true);
    return get().status;
  },
}));

registerReset(() => useHealth.setState({ status: 'idle', snapshot: null }));
