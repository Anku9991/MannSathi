/** "Calm minutes": time spent in breathing sessions and listening to sounds (for Insights). */
import { create } from 'zustand';
import * as Crypto from 'expo-crypto';
import { listRecords, putRecord } from '@/storage/db';
import { registerReset } from '@/storage/wipe';
import { writesAllowed } from '@/storage/writeGate';
import { dayKey } from '@/utils/time';

export interface CalmSession {
  id: string;
  createdAt: number;
  day: string;
  kind: 'breathing' | 'sounds';
  seconds: number;
}

interface CalmState {
  items: CalmSession[];
  load: () => Promise<void>;
  add: (kind: CalmSession['kind'], seconds: number) => Promise<void>;
}

export const useCalm = create<CalmState>()((set, get) => ({
  items: [],
  load: async () => set({ items: await listRecords<CalmSession>('calm') }),
  add: async (kind, seconds) => {
    if (seconds < 30 || !writesAllowed()) return; // don't count accidental taps, or log during a wipe
    const now = Date.now();
    const s: CalmSession = {
      id: Crypto.randomUUID(),
      createdAt: now,
      day: dayKey(now),
      kind,
      seconds: Math.round(seconds),
    };
    await putRecord('calm', s.id, s.createdAt, s);
    set({ items: [...get().items, s] });
  },
}));

registerReset(() => useCalm.setState({ items: [] }));
