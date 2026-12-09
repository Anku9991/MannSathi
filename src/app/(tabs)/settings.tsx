import React, { useCallback, useState } from 'react';
import { Linking, Platform, StyleSheet, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { LinkRow, ToggleRow } from '@/components/SettingRow';
import { Button } from '@/components/Button';
import { seedLowMoodRun, seedSampleCheckins } from '@/dev/sampleData';
import { TimeStepper } from '@/components/TimeStepper';
import { useSettings, type Language, type ThemePreference } from '@/store/settings';
import { useAssessments } from '@/store/assessments';
import { useCompanion } from '@/store/companion';
import { companionAvailable } from '@/companion/config';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, radius, spacing, touchTarget, typeScale } from '@/theme/tokens';
import { exportAndShare, type ExportResult } from '@/storage/exportFile';
import { selectToday, useCheckins } from '@/store/checkins';
import {
  cancelReminder,
  notificationPermission,
  scheduleReminders,
  type NotificationPermission,
} from '@/utils/reminders';

export default function Settings() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const s = useSettings();
  const assessments = useAssessments((a) => a.items);
  const clearAssessments = useAssessments((a) => a.clearAll);
  const [permission, setPermission] = useState<NotificationPermission>('undetermined');
  const [exportState, setExportState] = useState<ExportResult | 'busy' | null>(null);
  const checkedInToday = useCheckins((c) => !!selectToday(c));

  // Re-check on focus: the person may have turned notifications off in phone settings.
  useFocusEffect(
    useCallback(() => {
      void notificationPermission().then(setPermission);
    }, []),
  );

  const setReminder = async (enabled: boolean, hour = s.reminder.hour, minute = s.reminder.minute) => {
    if (!enabled) {
      s.update({ reminder: { enabled: false, hour, minute } });
      await cancelReminder().catch(() => undefined);
      return;
    }
    const ok = await scheduleReminders(hour, minute, checkedInToday).catch(() => false);
    s.update({ reminder: { enabled: ok, hour, minute } });
    setPermission(await notificationPermission());
    if (!ok) setPermission('denied');
  };

  const runExport = async () => {
    setExportState('busy');
    setExportState(await exportAndShare(t('settings.exportDialog')));
  };
  const remindersBlocked = permission === 'denied';

  return (
    <Screen>
      <AppText variant="title">{t('settings.title')}</AppText>

      <Section title={t('settings.name')}>
        <TextInput
          value={s.name}
          onChangeText={(name) => s.update({ name: name.slice(0, 40) })}
          placeholder={t('onboarding.namePlaceholder')}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t('settings.name')}
          maxLength={40}
          maxFontSizeMultiplier={maxFontScale}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceAlt,
              fontFamily: font('medium'),
              fontSize: typeScale.body.size,
            },
          ]}
        />
      </Section>

      <Section title={t('settings.hospitalSection')}>
        <ToggleRow
          icon="hospital"
          label={t('settings.kioskMode')}
          hint={t('settings.kioskModeHint')}
          value={s.kioskMode}
          onChange={(kioskMode) => s.update({ kioskMode })}
        />
        <LinkRow icon="sparkle" label={t('settings.openKiosk')} onPress={() => router.push('/kiosk')} />
        <AppText variant="label">{t('settings.hospitalName')}</AppText>
        <TextInput
          value={s.hospitalName}
          onChangeText={(hospitalName) => s.update({ hospitalName: hospitalName.slice(0, 80) })}
          placeholder={t('settings.hospitalName')}
          placeholderTextColor={colors.textMuted}
          maxLength={80}
          maxFontSizeMultiplier={maxFontScale}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceAlt,
              fontFamily: font('medium'),
              fontSize: typeScale.body.size,
            },
          ]}
        />
        <AppText variant="label">{t('settings.psychiatryDept')}</AppText>
        <TextInput
          value={s.psychiatryDepartment}
          onChangeText={(psychiatryDepartment) => s.update({ psychiatryDepartment: psychiatryDepartment.slice(0, 90) })}
          placeholder={t('settings.psychiatryDept')}
          placeholderTextColor={colors.textMuted}
          maxLength={90}
          maxFontSizeMultiplier={maxFontScale}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceAlt,
              fontFamily: font('medium'),
              fontSize: typeScale.body.size,
            },
          ]}
        />
        <AppText variant="label">{t('settings.psychiatryLocation')}</AppText>
        <TextInput
          value={s.psychiatryLocation}
          onChangeText={(psychiatryLocation) => s.update({ psychiatryLocation: psychiatryLocation.slice(0, 80) })}
          placeholder={t('settings.psychiatryLocation')}
          placeholderTextColor={colors.textMuted}
          maxLength={80}
          maxFontSizeMultiplier={maxFontScale}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceAlt,
              fontFamily: font('medium'),
              fontSize: typeScale.body.size,
            },
          ]}
        />
        <AppText variant="label">{t('settings.psychiatryHours')}</AppText>
        <TextInput
          value={s.psychiatryHours}
          onChangeText={(psychiatryHours) => s.update({ psychiatryHours: psychiatryHours.slice(0, 60) })}
          placeholder={t('settings.psychiatryHours')}
          placeholderTextColor={colors.textMuted}
          maxLength={60}
          maxFontSizeMultiplier={maxFontScale}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceAlt,
              fontFamily: font('medium'),
              fontSize: typeScale.body.size,
            },
          ]}
        />
        <AppText variant="label">{t('settings.psychiatryPhone')}</AppText>
        <TextInput
          value={s.psychiatryPhone}
          onChangeText={(psychiatryPhone) => s.update({ psychiatryPhone: psychiatryPhone.slice(0, 24) })}
          placeholder={t('settings.psychiatryPhone')}
          placeholderTextColor={colors.textMuted}
          keyboardType="phone-pad"
          maxLength={24}
          maxFontSizeMultiplier={maxFontScale}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceAlt,
              fontFamily: font('medium'),
              fontSize: typeScale.body.size,
            },
          ]}
        />
        <AppText variant="caption" color="textMuted">
          {t('settings.kioskStats', {
            total: assessments.length,
            referred: assessments.filter((a) => a.needsPsychiatryConsult).length,
          })}
        </AppText>
        {assessments.length > 0 && (
          <Button variant="ghost" size="md" label={t('settings.clearScreenings')} onPress={clearAssessments} />
        )}
      </Section>

      <Section title={t('settings.language')}>
        <Segmented<Language>
          accessibilityLabel={t('settings.language')}
          value={s.language}
          onChange={(language) => s.update({ language })}
          options={[
            { value: 'en', label: t('settings.languageEnglish') },
            { value: 'hi', label: t('settings.languageHindi') },
          ]}
        />
      </Section>

      <Section title={t('settings.theme')}>
        <Segmented<ThemePreference>
          accessibilityLabel={t('settings.theme')}
          value={s.theme}
          onChange={(theme) => s.update({ theme })}
          options={[
            { value: 'system', label: t('settings.themeSystem') },
            { value: 'light', label: t('settings.themeLight') },
            { value: 'dark', label: t('settings.themeDark') },
          ]}
        />
      </Section>

      <Section title={t('settings.sound')}>
        <ToggleRow
          icon="sounds"
          label={t('settings.sound')}
          value={s.soundEnabled}
          onChange={(soundEnabled) => s.update({ soundEnabled })}
        />
        <ToggleRow
          icon="breathe"
          label={t('settings.voiceGuidance')}
          value={s.voiceGuidance}
          onChange={(voiceGuidance) => s.update({ voiceGuidance })}
        />
        <ToggleRow
          icon="sparkle"
          label={t('settings.uiSounds')}
          hint={t('settings.uiSoundsHint')}
          value={s.uiSoundsEnabled}
          onChange={(uiSoundsEnabled) => s.update({ uiSoundsEnabled })}
        />
        <ToggleRow
          icon="band"
          label={t('settings.haptics')}
          value={s.hapticsEnabled}
          onChange={(hapticsEnabled) => s.update({ hapticsEnabled })}
        />
      </Section>

      <Section title={t('settings.reminders')}>
        {Platform.OS === 'web' ? (
          <AppText variant="label" color="textMuted">
            {t('settings.remindersWeb')}
          </AppText>
        ) : (
          <>
            <ToggleRow
              icon="bell"
              label={t('onboarding.reminderLabel')}
              hint={t('onboarding.reminderHint')}
              value={s.reminder.enabled}
              onChange={(v) => void setReminder(v)}
            />
            {s.reminder.enabled && (
              <TimeStepper
                hour={s.reminder.hour}
                minute={s.reminder.minute}
                onChange={(h, m) => void setReminder(true, h, m)}
              />
            )}
            {s.reminder.enabled && !remindersBlocked && (
              <AppText variant="caption" color="textMuted">
                {t('settings.reminderSkip')}
              </AppText>
            )}
            {remindersBlocked && (
              <>
                <AppText variant="caption" color="care" accessibilityRole="alert">
                  {t('onboarding.notificationsDenied')}
                </AppText>
                <Button
                  variant="ghost"
                  size="md"
                  label={t('settings.openPhoneSettings')}
                  onPress={() => void Linking.openSettings().catch(() => undefined)}
                />
              </>
            )}
          </>
        )}
      </Section>

      <Section title={t('settings.band')}>
        <LinkRow
          icon="band"
          label={t('band.title')}
          value={t(
            {
              demo: 'band.sourceDemo',
              healthConnect: 'band.sourceHealthConnect',
              healthKit: 'band.sourceHealthKit',
              none: 'band.sourceOff',
            }[s.healthSource],
          )}
          onPress={() => router.push('/band')}
        />
      </Section>

      {companionAvailable && (
        <Section title={t('settings.companion')}>
          <ToggleRow
            icon="chat"
            label={t('settings.companion')}
            hint={t('settings.companionHint')}
            value={s.companionEnabled}
            onChange={(on) => {
              s.update({ companionEnabled: on });
              // Turning it off also forgets the current conversation.
              if (!on) useCompanion.getState().clear();
            }}
          />
          {s.companionEnabled && (
            <>
              <ToggleRow
                icon="insights"
                label={t('companion.shareSummary')}
                hint={t('companion.shareSummaryHint')}
                value={s.companionShareSummary}
                onChange={(v) => s.update({ companionShareSummary: v })}
              />
              <LinkRow icon="chat" label={t('settings.companionOpen')} onPress={() => router.push('/companion')} />
            </>
          )}
        </Section>
      )}

      <Section title={t('settings.privacy')}>
        <AppText variant="label" color="textMuted">
          {t('settings.privacyBody')}
        </AppText>
        {companionAvailable && s.companionEnabled && (
          <AppText variant="caption" color="textMuted">
            {t('settings.privacyCompanion')}
          </AppText>
        )}
        <LinkRow
          icon="export"
          label={t('settings.export')}
          value={t('settings.exportHint')}
          onPress={() => void runExport()}
        />
        {exportState && exportState !== 'busy' && (
          <AppText variant="caption" color={exportState === 'shared' ? 'textMuted' : 'care'} accessibilityRole="alert">
            {t(
              {
                shared: 'settings.exportDone',
                unavailable: 'settings.exportUnavailable',
                error: 'settings.exportError',
              }[exportState],
            )}
          </AppText>
        )}
        <LinkRow
          icon="trash"
          tone="care"
          label={t('settings.deleteAll')}
          value={t('settings.deleteAllHint')}
          onPress={() => router.push('/delete-data')}
        />
      </Section>

      {__DEV__ && <DevTools />}

      <Section title={t('settings.about')}>
        <AppText variant="label">{t('common.disclaimer')}</AppText>
        <AppText variant="caption" color="textMuted">
          {t('common.appName')} {Constants.expoConfig?.version ?? ''}
        </AppText>
      </Section>
    </Screen>
  );
}

/** Development builds only: fill Insights with sample data for testing. */
function DevTools() {
  const { t } = useTranslation();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn().catch(() => undefined);
    setBusy(false);
    setDone(true);
  };
  return (
    <Section title={t('settings.devTools')}>
      <Button
        variant="secondary"
        size="md"
        label={t('settings.devSeed')}
        loading={busy}
        onPress={() => void run(seedSampleCheckins)}
      />
      <Button
        variant="ghost"
        size="md"
        label={t('settings.devSeedLow')}
        disabled={busy}
        onPress={() => void run(seedLowMoodRun)}
      />
      {done && (
        <AppText variant="caption" color="textMuted" accessibilityRole="alert">
          {t('settings.devSeedDone')}
        </AppText>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: touchTarget + 8, borderRadius: radius.sm, paddingHorizontal: spacing.md },
});
