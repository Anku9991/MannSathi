/**
 * Cues for a breathing session:
 *  - tones: a rising "inhale" pad, a falling "exhale" pad, a quiet bell for holds
 *  - voice: "Breathe in… breathe out…" spoken by the phone's own text-to-speech (EN/HI)
 *  - haptics: a soft pulse at each phase change and a very light tick each second of in/out breath
 * Everything checks Settings (sound, voice guidance, vibration) every time.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import i18n from '@/i18n';
import type { Phase } from '@/logic/breathing';
import { useSettings } from '@/store/settings';
import { feedback } from '@/utils/feedback';
import { BREATH } from './assets';

type CueKey = keyof typeof BREATH;
let players: Partial<Record<CueKey, AudioPlayer>> = {};

export async function prepareBreathingCues() {
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: false,
    interruptionMode: 'mixWithOthers',
  });
  (Object.keys(BREATH) as CueKey[]).forEach((k) => {
    if (!players[k]) players[k] = createAudioPlayer(BREATH[k]);
  });
}

export function releaseBreathingCues() {
  Object.values(players).forEach((p) => {
    try {
      p?.pause();
      p?.remove();
    } catch {
      // ignore
    }
  });
  players = {};
  void Speech.stop();
}

function toneFor(phase: Phase): CueKey {
  if (phase.kind === 'inhale') return 'inhale4';
  if (phase.kind === 'exhale') return phase.seconds >= 6 ? 'exhale8' : 'exhale4';
  return 'hold';
}

const VOICE_KEY = {
  inhale: 'breathe.voiceInhale',
  hold: 'breathe.voiceHold',
  exhale: 'breathe.voiceExhale',
  rest: 'breathe.voiceRest',
} as const;

export function phaseCue(phase: Phase) {
  const { soundEnabled, voiceGuidance, language } = useSettings.getState();
  feedback.soft();
  if (!soundEnabled) return;
  const p = players[toneFor(phase)];
  if (p) {
    try {
      p.volume = voiceGuidance ? 0.45 : 0.75;
      void p.seekTo(0).then(() => p.play());
    } catch {
      // ignore
    }
  }
  if (voiceGuidance) {
    void Speech.stop();
    Speech.speak(i18n.t(VOICE_KEY[phase.kind]), {
      language: language === 'hi' ? 'hi-IN' : 'en-IN',
      rate: 0.82,
      pitch: 0.95,
      volume: 1,
    });
  }
}

/** Gentle per-second tick while breathing in or out (not during holds, to keep them still). */
export function secondTick(phase: Phase) {
  if (phase.kind === 'inhale' || phase.kind === 'exhale') feedback.tap();
}

export function stopVoice() {
  void Speech.stop();
}
