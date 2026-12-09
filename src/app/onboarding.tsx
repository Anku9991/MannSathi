import React, { useState } from 'react';
import { StyleSheet, TextInput, View, Platform } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { Illustration } from '@/components/Illustration';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ToggleRow } from '@/components/SettingRow';
import { TimeStepper } from '@/components/TimeStepper';
import { useSettings, type Language } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, motion, radius, spacing, touchTarget, typeScale } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';
import { scheduleReminders } from '@/utils/reminders';
import { decorative } from '@/utils/a11y';

const TOTAL = 3;

export default function Onboarding() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const settings = useSettings();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(settings.name);
  // Reminders need the phone app (a web page can't schedule notifications without a server).
  const [reminderOn, setReminderOn] = useState(Platform.OS !== 'web');
  const [hour, setHour] = useState(settings.reminder.hour);
  const [minute, setMinute] = useState(settings.reminder.minute);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const finish = async () => {
    setBusy(true);
    let enabled = reminderOn;
    if (reminderOn) {
      try {
        enabled = await scheduleReminders(hour, minute, false);
      } catch {
        enabled = false;
      }
      if (!enabled) {
        setReminderOn(false);
        setNotice(t('onboarding.notificationsDenied'));
        setBusy(false);
        return; // let the user read the notice; next tap continues without reminder
      }
    }
    settings.update({ name: name.trim().slice(0, 40), reminder: { enabled, hour, minute } });
    settings.completeOnboarding();
    feedback.success();
    router.replace('/home');
  };

  const next = () => (step < TOTAL - 1 ? setStep(step + 1) : void finish());

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <>
          <Dots step={step} />
          <Button
            label={step === TOTAL - 1 ? t('onboarding.start') : t('common.continue')}
            onPress={next}
            loading={busy}
          />
          {step > 0 && <Button variant="ghost" label={t('common.back')} onPress={() => setStep(step - 1)} />}
        </>
      }
    >
      <View style={styles.topBar}>
        <AppText variant="label" color="textMuted">
          {t('onboarding.step', { current: step + 1, total: TOTAL })}
        </AppText>
        <LanguagePill />
      </View>

      <Animated.View
        key={step}
        entering={FadeInRight.duration(motion.slow)}
        exiting={FadeOutLeft.duration(motion.fast)}
        style={styles.slide}
      >
        {step === 0 && (
          <>
            <View style={styles.art}>
              <Illustration kind="welcome" />
            </View>
            <AppText variant="display">{t('onboarding.slide1Title')}</AppText>
            <AppText color="textMuted">{t('onboarding.slide1Body')}</AppText>
            <Card tone="careTint" style={styles.note} accessibilityRole="text">
              <Icon name="info" color={colors.onCareTint} />
              <AppText variant="label" color="onCareTint" style={styles.flex}>
                {t('common.disclaimer')}
              </AppText>
            </Card>
          </>
        )}

        {step === 1 && (
          <>
            <View style={styles.art}>
              <Illustration kind="privacy" />
            </View>
            <AppText variant="display">{t('onboarding.slide2Title')}</AppText>
            <AppText color="textMuted">{t('onboarding.slide2Body')}</AppText>
            <View style={styles.points}>
              <Point icon="lock" text={t('onboarding.slide2Point1')} />
              <Point icon="shield" text={t('onboarding.slide2Point2')} />
              <Point icon="trash" text={t('onboarding.slide2Point3')} />
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <AppText variant="display">{t('onboarding.slide3Title')}</AppText>
            <AppText color="textMuted">{t('onboarding.slide3Body')}</AppText>
            <Card style={styles.formCard}>
              <AppText variant="bodyStrong" nativeID="nameLabel">
                {t('onboarding.nameLabel')}
              </AppText>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('onboarding.namePlaceholder')}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('onboarding.nameLabel')}
                autoComplete="given-name"
                textContentType="givenName"
                autoCapitalize="words"
                returnKeyType="done"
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
            </Card>
            {Platform.OS !== 'web' && (
              <Card style={styles.formCard}>
                <ToggleRow
                  icon="bell"
                  label={t('onboarding.reminderLabel')}
                  hint={t('onboarding.reminderHint')}
                  value={reminderOn}
                  onChange={(v) => {
                    setReminderOn(v);
                    setNotice(null);
                  }}
                />
                {reminderOn && (
                  <Animated.View entering={FadeIn.duration(motion.base)}>
                    <TimeStepper
                      hour={hour}
                      minute={minute}
                      onChange={(h, m) => {
                        setHour(h);
                        setMinute(m);
                      }}
                    />
                  </Animated.View>
                )}
                {notice && (
                  <AppText variant="caption" color="care" accessibilityLiveRegion="polite" accessibilityRole="alert">
                    {notice}
                  </AppText>
                )}
              </Card>
            )}
            <AppText variant="caption" color="textMuted">
              {t('common.disclaimer')}
            </AppText>
          </>
        )}
      </Animated.View>
    </Screen>
  );
}

function Point({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.point}>
      <View style={[styles.pointIcon, { backgroundColor: colors.primaryTint }]}>
        <Icon name={icon} color={colors.onPrimaryTint} size={20} />
      </View>
      <AppText variant="bodyStrong" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

function Dots({ step }: { step: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.dots} {...decorative}>
      {Array.from({ length: TOTAL }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            { backgroundColor: i === step ? colors.primary : colors.border, width: i === step ? 22 : 8 },
          ]}
        />
      ))}
    </View>
  );
}

function LanguagePill() {
  const { colors } = useTheme();
  const language = useSettings((s) => s.language);
  const update = useSettings((s) => s.update);
  const opts: { value: Language; label: string; a11y: string }[] = [
    { value: 'en', label: 'EN', a11y: 'English' },
    { value: 'hi', label: 'हिं', a11y: 'हिन्दी' },
  ];
  return (
    <View style={[styles.pill, { backgroundColor: colors.surfaceAlt }]} accessibilityRole="radiogroup">
      {opts.map((o) => {
        const selected = o.value === language;
        return (
          <PressableScale
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.a11y}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => update({ language: o.value })}
            style={[styles.pillItem, selected && { backgroundColor: colors.primary }]}
          >
            <AppText variant="label" weight="semibold" color={selected ? 'onPrimary' : 'text'}>
              {o.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  slide: { gap: spacing.md },
  art: { alignItems: 'center', paddingVertical: spacing.md },
  note: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginTop: spacing.xs },
  flex: { flex: 1 },
  points: { gap: spacing.sm, marginTop: spacing.xs },
  point: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pointIcon: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: { gap: spacing.sm },
  input: { minHeight: touchTarget + 8, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingBottom: spacing.xs },
  dot: { height: 8, borderRadius: 4 },
  pill: { flexDirection: 'row', borderRadius: radius.pill, padding: 3 },
  pillItem: {
    minWidth: touchTarget + 4,
    minHeight: touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
});
