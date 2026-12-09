/**
 * Very subtle UI sounds (check-in completed, streak milestone).
 * - Off by default; needs both "Sounds" and "Small app sounds" switched on.
 * - Respects the phone's silent mode: the audio session is set to *not* play in silent mode.
 * - Skipped while ambient sounds are playing, so the sleep-sound session is never disturbed.
 */
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useSettings } from '@/store/settings';
import { useAmbient } from './ambient';
import { UI } from './assets';

export type UiSound = 'complete' | 'streak';

export function playUiSound(sound: UiSound) {
  const { soundEnabled, uiSoundsEnabled } = useSettings.getState();
  if (!soundEnabled || !uiSoundsEnabled || useAmbient.getState().playing) return;
  void (async () => {
    try {
      await setAudioModeAsync({
        playsInSilentMode: false,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      });
      const p = createAudioPlayer(UI[sound]);
      p.volume = 0.6;
      p.play();
      setTimeout(() => {
        try {
          p.remove();
        } catch {
          // ignore
        }
      }, 2500);
    } catch {
      // UI sounds are optional; never let them break a flow.
    }
  })();
}
