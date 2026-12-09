import { create } from 'zustand';
import * as Crypto from 'expo-crypto';
import { deleteRecord, listRecords, putRecord } from '@/storage/db';
import { deleteVoiceNote } from '@/storage/voiceNotes';
import { registerReset } from '@/storage/wipe';
import { currentStreak, type CheckIn } from '@/logic/mood';
import { dayKey } from '@/utils/time';

interface CheckinsState {
  items: CheckIn[];
  loaded: boolean;
  load: () => Promise<void>;
  add: (input: Omit<CheckIn, 'id' | 'createdAt' | 'day'>) => Promise<CheckIn>;
  remove: (id: string) => Promise<void>;
}

export const useCheckins = create<CheckinsState>()((set, get) => ({
  items: [],
  loaded: false,
  load: async () => {
    const items = await listRecords<CheckIn>('checkin');
    set({ items, loaded: true });
  },
  add: async (input) => {
    const now = Date.now();
    const checkin: CheckIn = { ...input, id: Crypto.randomUUID(), createdAt: now, day: dayKey(now) };
    await putRecord('checkin', checkin.id, checkin.createdAt, checkin);
    set({ items: [...get().items, checkin] });
    return checkin;
  },
  remove: async (id) => {
    const c = get().items.find((i) => i.id === id);
    if (c?.voiceNoteId) deleteVoiceNote(c.voiceNoteId);
    await deleteRecord(id);
    set({ items: get().items.filter((i) => i.id !== id) });
  },
}));

registerReset(() => useCheckins.setState({ items: [], loaded: true }));

export const selectStreak = (s: CheckinsState) =>
  currentStreak(
    s.items.map((i) => i.day),
    dayKey(Date.now()),
  );
export const selectToday = (s: CheckinsState) => {
  const today = dayKey(Date.now());
  const list = s.items.filter((i) => i.day === today);
  return list[list.length - 1];
};
