/**
 * Central place for tactile feedback. Every haptic in the app goes through here so the
 * Settings switch is always respected.
 */
import * as Haptics from 'expo-haptics';
import { useSettings } from '@/store/settings';

const enabled = () => useSettings.getState().hapticsEnabled;

export const feedback = {
  tap() {
    if (enabled()) void Haptics.selectionAsync().catch(() => undefined);
  },
  soft() {
    if (enabled()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => undefined);
  },
  light() {
    if (enabled()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
  success() {
    if (enabled()) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  },
};
