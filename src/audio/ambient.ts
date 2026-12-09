/**
 * Ambient sound mixer: up to two loops at once, each with its own volume, soft fades
 * (never abrupt starts or stops), lock-screen playback and a sleep timer that fades out.
 *
 * The players live here at module level, not in a screen, so sound keeps playing while the
 * person moves around the app or locks the phone.
 */
import { AppState } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { create } from 'zustand';
import i18n from '@/i18n';
import { useCalm } from '@/store/calm';
import { useSettings } from '@/store/settings';
import { registerReset } from '@/storage/wipe';
import { AMBIENT, type SoundId } from './assets';
import { cancelFade, fadeTo } from './fade';

export const MAX_SOUNDS = 2;
const FADE_IN_MS = 2500;
const FADE_OUT_MS = 1500;
const TIMER_FADE_MS = 30_000;
export const TIMER_OPTIONS = [0, 15, 30, 45, 60] as const;

export interface Channel {
  id: SoundId;
  volume: number; // 0..1
}

interface AmbientState {
  channels: Channel[];
  playing: boolean;
  /** epoch ms when the sleep timer ends, or null */
  timerEndsAt: number | null;
  timerMinutes: number;
  toggleSound: (id: SoundId) => 'added' | 'removed' | 'full';
  setVolume: (id: SoundId, volume: number) => void;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  stop: () => Promise<void>;
  setTimer: (minutes: number) => void;
}

const players = new Map<SoundId, AudioPlayer>();
let lockScreenOwner: AudioPlayer | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let listenStart: number | null = null;

async function ambientAudioMode() {
  await setAudioModeAsync({
    playsInSilentMode: true, // media the person chose to play, like a music app
    shouldPlayInBackground: true, // keep playing with the screen locked
    interruptionMode: 'doNotMix',
  });
}

function getPlayer(id: SoundId): AudioPlayer {
  let p = players.get(id);
  if (!p) {
    p = createAudioPlayer(AMBIENT[id].source);
    p.loop = true;
    p.volume = 0;
    players.set(id, p);
  }
  return p;
}

async function releasePlayer(id: SoundId, fadeMs = FADE_OUT_MS) {
  const p = players.get(id);
  if (!p) return;
  players.delete(id);
  await fadeTo(p, 0, fadeMs);
  cancelFade(p);
  try {
    if (p === lockScreenOwner) {
      p.clearLockScreenControls();
      lockScreenOwner = null;
    }
    p.pause();
    p.remove();
  } catch {
    // already released
  }
}

function updateLockScreen(channels: Channel[]) {
  const first = channels[0] ? players.get(channels[0].id) : undefined;
  const title = channels.map((c) => i18n.t(`sounds.names.${c.id}`)).join(' + ');
  try {
    if (lockScreenOwner && lockScreenOwner !== first) {
      lockScreenOwner.clearLockScreenControls();
      lockScreenOwner = null;
    }
    if (first) {
      if (lockScreenOwner === first) first.updateLockScreenMetadata({ title, artist: 'MannSaathi' });
      else first.setActiveForLockScreen(true, { title, artist: 'MannSaathi' });
      lockScreenOwner = first;
    }
  } catch {
    // Lock-screen controls are not available everywhere (e.g. web app).
  }
}

function logListening() {
  if (listenStart) {
    void useCalm.getState().add('sounds', (Date.now() - listenStart) / 1000);
    listenStart = null;
  }
}

function clearTimer() {
  if (timer) clearTimeout(timer);
  timer = null;
}

export const useAmbient = create<AmbientState>()((set, get) => {
  const scheduleTimer = () => {
    clearTimer();
    const { timerEndsAt, playing } = get();
    if (!timerEndsAt || !playing) return;
    const startFadeIn = timerEndsAt - TIMER_FADE_MS - Date.now();
    timer = setTimeout(
      () => {
        void (async () => {
          const ms = Math.max(1000, Math.min(TIMER_FADE_MS, get().timerEndsAt! - Date.now()));
          await Promise.all([...players.values()].map((p) => fadeTo(p, 0, ms)));
          if (get().timerEndsAt && Date.now() >= get().timerEndsAt! - 500) await get().stop();
        })();
      },
      Math.max(0, startFadeIn),
    );
  };

  return {
    channels: [],
    playing: false,
    timerEndsAt: null,
    timerMinutes: 0,

    toggleSound: (id) => {
      const { channels, playing } = get();
      if (channels.some((c) => c.id === id)) {
        const next = channels.filter((c) => c.id !== id);
        set({ channels: next, ...(next.length === 0 ? { playing: false } : {}) });
        void releasePlayer(id);
        if (next.length === 0) {
          logListening();
          clearTimer();
        } else updateLockScreen(next);
        return 'removed';
      }
      if (channels.length >= MAX_SOUNDS) return 'full';
      const next = [...channels, { id, volume: channels.length === 0 ? 0.8 : 0.5 }];
      set({ channels: next });
      if (playing) {
        const p = getPlayer(id);
        p.play();
        void fadeTo(p, next[next.length - 1]!.volume, FADE_IN_MS);
        updateLockScreen(next);
      } else {
        void get().play();
      }
      return 'added';
    },

    setVolume: (id, volume) => {
      set({ channels: get().channels.map((c) => (c.id === id ? { ...c, volume } : c)) });
      const p = players.get(id);
      if (p && get().playing) {
        cancelFade(p);
        p.volume = volume;
      }
    },

    play: async () => {
      const { channels } = get();
      if (!channels.length || !useSettings.getState().soundEnabled) return;
      await ambientAudioMode();
      set({ playing: true });
      listenStart = listenStart ?? Date.now();
      for (const c of channels) {
        const p = getPlayer(c.id);
        p.play();
        void fadeTo(p, c.volume, FADE_IN_MS);
      }
      updateLockScreen(channels);
      if (get().timerMinutes && !get().timerEndsAt) set({ timerEndsAt: Date.now() + get().timerMinutes * 60_000 });
      scheduleTimer();
    },

    pause: async () => {
      set({ playing: false });
      clearTimer();
      logListening();
      await Promise.all(
        [...players.values()].map(async (p) => {
          await fadeTo(p, 0, FADE_OUT_MS);
          if (!get().playing) p.pause();
        }),
      );
    },

    stop: async () => {
      set({ playing: false, timerEndsAt: null });
      clearTimer();
      logListening();
      await Promise.all([...players.keys()].map((id) => releasePlayer(id)));
    },

    setTimer: (minutes) => {
      set({ timerMinutes: minutes, timerEndsAt: minutes && get().playing ? Date.now() + minutes * 60_000 : null });
      // Restore full volume if a timer fade-out had already begun.
      if (get().playing)
        for (const c of get().channels) {
          const p = players.get(c.id);
          if (p) void fadeTo(p, c.volume, 800);
        }
      scheduleTimer();
    },
  };
});

// If the phone suspended JS while the timer ran out, stop as soon as the app wakes.
AppState.addEventListener('change', (s) => {
  const { timerEndsAt, playing, stop } = useAmbient.getState();
  if (s === 'active' && playing && timerEndsAt && Date.now() >= timerEndsAt) void stop();
});

// Turning sounds off in Settings stops everything.
useSettings.subscribe((s, prev) => {
  if (prev.soundEnabled && !s.soundEnabled) void useAmbient.getState().stop();
});

registerReset(() => {
  void useAmbient.getState().stop();
  useAmbient.setState({ channels: [], timerMinutes: 0 });
});
