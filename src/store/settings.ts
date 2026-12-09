import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { secureJsonStorage } from '@/storage/secureJsonStorage';

export type Language = 'en' | 'hi';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface ReminderSetting {
  enabled: boolean;
  hour: number;
  minute: number;
}

export interface SettingsState {
  hasOnboarded: boolean;
  name: string;
  language: Language;
  /** True once the user picked a language themselves (then we stop following the phone). */
  languageChosen: boolean;
  theme: ThemePreference;
  /** Master switch for all app audio (UI sounds, breathing tones, voice) */
  soundEnabled: boolean;
  /** Tiny confirmation sounds (check-in saved, streak). Off by default. */
  uiSoundsEnabled: boolean;
  hapticsEnabled: boolean;
  voiceGuidance: boolean;
  reminder: ReminderSetting;
  /** Where the band data comes from. 'demo' until a real provider is connected. */
  healthSource: 'demo' | 'healthConnect' | 'healthKit' | 'none';
  /** AI companion (Phase 6). Off until the person reads what it is and turns it on. */
  companionEnabled: boolean;
  /** Send a few check-in numbers (last 7 days) with each chat message. Off by default. */
  companionShareSummary: boolean;
  /** Hospital reception kiosk mode: opens on the Check Your Mental Health welcome screen. */
  kioskMode: boolean;
  hospitalName: string;
  psychiatryDepartment: string;
  psychiatryLocation: string;
  psychiatryHours: string;
  psychiatryPhone: string;
}

interface SettingsActions {
  update: (patch: Partial<SettingsState>) => void;
  completeOnboarding: () => void;
  reset: () => void;
}

export const defaultSettings: SettingsState = {
  hasOnboarded: false,
  name: '',
  language: 'en',
  languageChosen: false,
  theme: 'system',
  soundEnabled: true,
  uiSoundsEnabled: false,
  hapticsEnabled: true,
  voiceGuidance: true,
  reminder: { enabled: false, hour: 20, minute: 30 },
  healthSource: 'demo',
  companionEnabled: false,
  companionShareSummary: false,
  kioskMode: true,
  hospitalName: 'Arogya Care Multispeciality Hospital',
  psychiatryDepartment: 'Department of Psychiatry & Behavioural Sciences',
  psychiatryLocation: 'OPD Block B, 2nd Floor · Room 204',
  psychiatryHours: 'Mon–Sat · 9:00 AM – 5:00 PM',
  psychiatryPhone: '+91 11 4000 1234',
};

export const useSettings = create<SettingsState & SettingsActions>()(
  persist(
    (set) => ({
      ...defaultSettings,
      update: (patch) => set(patch.language ? { ...patch, languageChosen: true } : patch),
      completeOnboarding: () => set({ hasOnboarded: true }),
      reset: () => set({ ...defaultSettings }),
    }),
    {
      name: 'ms.settings',
      version: 1,
      storage: createJSONStorage(() => secureJsonStorage),
      partialize: ({ update: _u, completeOnboarding: _c, reset: _r, ...rest }) => rest,
    },
  ),
);

/** True once saved settings have been loaded from the keystore. */
export function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useSettings.persist.onFinishHydration(cb),
    () => useSettings.persist.hasHydrated(),
    () => false,
  );
}
