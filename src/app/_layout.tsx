import 'react-native-reanimated';
import '@/i18n';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { deviceLanguage, setLanguage } from '@/i18n';
import { useCalm } from '@/store/calm';
import { useCheckins } from '@/store/checkins';
import { useSettings, useSettingsHydrated } from '@/store/settings';
import '@/store/assessments';
import { registerReset } from '@/storage/wipe';
import { appFonts } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { configureNotificationHandler } from '@/utils/reminders';
import { startReminderSync } from '@/utils/reminderSync';
import { useReminderTap } from '@/utils/useReminderTap';
import { setUpWebApp } from '@/utils/webApp';

void SplashScreen.preventAutoHideAsync();
setUpWebApp();
configureNotificationHandler();
// After "Delete all my data", keep showing the language the person was using for the rest of this
// session (in memory only — the stored settings are removed right after this runs).
registerReset(() => {
  const { language } = useSettings.getState();
  useSettings.getState().reset();
  useSettings.setState({ language });
});

function AppStack() {
  const { colors, scheme } = useTheme();
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
          animationDuration: 260,
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="kiosk" options={{ animation: 'fade' }} />
        <Stack.Screen name="assessment" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="assessment-result" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="consultation" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="checkin" options={{ animation: 'slide_from_bottom', gestureEnabled: true }} />
        <Stack.Screen name="result" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="support" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="breathe" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="sounds" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="band" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="delete-data" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="companion" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const hydrated = useSettingsHydrated();
  const language = useSettings((s) => s.language);

  // Until the user picks a language, follow the phone's language.
  useEffect(() => {
    if (!hydrated) return;
    const { languageChosen } = useSettings.getState();
    const device = deviceLanguage();
    if (!languageChosen && useSettings.getState().language !== device) useSettings.setState({ language: device });
  }, [hydrated]);

  useEffect(() => {
    setLanguage(language);
  }, [language]);

  // Load encrypted history once settings (and so the keystore) are ready.
  useEffect(() => {
    if (hydrated)
      void useCheckins
        .getState()
        .load()
        .catch(() => useCheckins.setState({ loaded: true }));
    if (hydrated)
      void useCalm
        .getState()
        .load()
        .catch(() => undefined);
  }, [hydrated]);

  // Once history is loaded, keep the reminder plan rolling (skips days already checked in).
  const historyLoaded = useCheckins((c) => c.loaded);
  useEffect(() => {
    if (hydrated && historyLoaded) return startReminderSync();
  }, [hydrated, historyLoaded]);

  const ready = (fontsLoaded || !!fontError) && hydrated;
  useReminderTap(ready);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppStack />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
