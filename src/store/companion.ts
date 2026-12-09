/**
 * The companion chat. Kept in memory only: it is not saved on the phone and disappears when the
 * app closes, when the person taps "Clear", turns the companion off, or deletes their data.
 *
 * Safety: before anything is sent, the message goes through the same on-device check as journal
 * notes. Words about self-harm or suicide are never sent; a helpline card appears instead.
 */
import { create } from 'zustand';
import { askCompanion, type CompanionError } from '@/companion/client';
import { COMPANION_LIMITS, trimConversation, type CompanionTurn } from '@/companion/protocol';
import { buildCheckinSummary } from '@/companion/summary';
import { checkNoteSafety } from '@/logic/safety';
import { registerReset } from '@/storage/wipe';
import { useCheckins } from './checkins';
import { useSettings } from './settings';
import { dayKey } from '@/utils/time';

export type ChatItem =
  | {
      id: string;
      kind: 'user';
      text: string;
      /** false: stays on this phone (not part of what is sent) */ shared: boolean;
    }
  | { id: string; kind: 'assistant'; text: string }
  | { id: string; kind: 'safety' }
  | { id: string; kind: 'declined' };

interface CompanionState {
  items: ChatItem[];
  sending: boolean;
  /** Set when the last message could not be delivered; "Try again" resends it. */
  error: CompanionError | null;
  send: (text: string, baseUrl: string) => Promise<void>;
  retry: (baseUrl: string) => Promise<void>;
  clear: () => void;
}

let seq = 0;
const nextId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`;

/** The turns the server sees: shared user messages and the companion's replies. */
export function conversationFor(items: ChatItem[]): CompanionTurn[] {
  const turns: CompanionTurn[] = [];
  for (const i of items) {
    if (i.kind === 'user' && i.shared) turns.push({ role: 'user', text: i.text });
    else if (i.kind === 'assistant') turns.push({ role: 'assistant', text: i.text });
  }
  return trimConversation(turns);
}

/** Increases whenever the chat is cleared, so a late reply to a cleared chat is dropped. */
let generation = 0;

export const useCompanion = create<CompanionState>()((set, get) => {
  const deliver = async (baseUrl: string) => {
    const gen = generation;
    const { language, companionShareSummary } = useSettings.getState();
    const summary = companionShareSummary
      ? buildCheckinSummary(useCheckins.getState().items, dayKey(Date.now()))
      : undefined;
    set({ sending: true, error: null });
    const outcome = await askCompanion(baseUrl, {
      lang: language,
      messages: conversationFor(get().items),
      ...(summary ? { summary } : {}),
    });
    if (gen !== generation) return; // chat was cleared meanwhile
    const items = get().items;
    const last = items[items.length - 1];
    const unshareLast = () => items.map((i) => (i === last && i.kind === 'user' ? { ...i, shared: false } : i));
    switch (outcome.kind) {
      case 'reply':
        set({ items: [...items, { id: nextId(), kind: 'assistant', text: outcome.text }], sending: false });
        break;
      case 'crisis':
        set({ items: [...unshareLast(), { id: nextId(), kind: 'safety' }], sending: false });
        break;
      case 'declined':
        set({ items: [...unshareLast(), { id: nextId(), kind: 'declined' }], sending: false });
        break;
      case 'error':
        set({ sending: false, error: outcome.error });
        break;
    }
  };

  return {
    items: [],
    sending: false,
    error: null,
    send: async (raw, baseUrl) => {
      const text = raw.trim().slice(0, COMPANION_LIMITS.maxChars);
      if (!text || get().sending) return;
      if (checkNoteSafety(text).concern) {
        // Never leaves the phone. Helplines first.
        set({
          items: [
            ...get().items,
            { id: nextId(), kind: 'user', text, shared: false },
            { id: nextId(), kind: 'safety' },
          ],
          error: null,
        });
        return;
      }
      // If an earlier message wasn't delivered it stays and goes along with this one.
      set({ items: [...get().items, { id: nextId(), kind: 'user', text, shared: true }] });
      await deliver(baseUrl);
    },
    retry: async (baseUrl) => {
      if (get().sending || !get().error) return;
      await deliver(baseUrl);
    },
    clear: () => {
      generation += 1;
      set({ items: [], sending: false, error: null });
    },
  };
});

registerReset(() => useCompanion.getState().clear());
