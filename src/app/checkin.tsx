import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { MoodPicker } from '@/components/checkin/MoodPicker';
import { StressScale } from '@/components/checkin/StressScale';
import { VoiceNote, type PendingVoiceNote } from '@/components/checkin/VoiceNote';
import { Icon, type IconName } from '@/components/icons/Icon';
import type { MoodLevel } from '@/components/MoodFace';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { pick, safetyMessages } from '@/content/messages';
import type { Sleep, StressLevel } from '@/logic/mood';
import { checkNoteSafety } from '@/logic/safety';
import { selectStreak, useCheckins } from '@/store/checkins';
import { useSettings } from '@/store/settings';
import { discardTemp, saveVoiceNote } from '@/storage/voiceNotes';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, motion, radius, spacing, touchTarget, typeScale } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';
import { HELPLINES, callNumber } from '@/utils/phone';
import { playUiSound } from '@/audio/uiSounds';

const STEPS = 4;
const NOTE_MAX = 500;
const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 100];

export default function CheckIn() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const lang = useSettings((s) => s.language);
  const add = useCheckins((s) => s.add);

  const [step, setStep] = useState(0);
  const [mood, setMood] = useState<MoodLevel | null>(null);
  const [sleep, setSleep] = useState<Sleep | null>(null);
  const [stress, setStress] = useState<StressLevel | null>(null);
  const [note, setNote] = useState('');
  const [voice, setVoice] = useState<PendingVoiceNote | null>(null);
  const [concern, setConcern] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Check the note as the person types (debounced) so support appears straight away.
  useEffect(() => {
    const id = setTimeout(() => setConcern(checkNoteSafety(note).concern), 600);
    return () => clearTimeout(id);
  }, [note]);

  // Throw away an unsaved temporary recording if the check-in is abandoned.
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      if (!saved.current) discardTemp(voiceRef.current?.uri);
    },
    [],
  );

  const answered = [mood !== null, sleep !== null, stress !== null, true][step]!;

  const goTo = (n: number) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setStep(Math.max(0, Math.min(STEPS - 1, n)));
  };
  /** After picking an answer, move on gently so the whole check-in takes about a minute. */
  const autoAdvance = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => setStep((s) => Math.min(STEPS - 1, s + 1)), 380);
  };

  const finish = async () => {
    if (mood === null || sleep === null || stress === null) return;
    setSaving(true);
    setError(null);
    try {
      const trimmed = note.trim();
      const safety = checkNoteSafety(trimmed).concern;
      let voiceNoteId: string | undefined;
      if (voice) voiceNoteId = await saveVoiceNote(voice.uri);
      const c = await add({
        mood,
        sleep,
        stress,
        ...(trimmed ? { note: trimmed } : {}),
        ...(voiceNoteId ? { voiceNoteId, voiceNoteMs: Math.round(voice!.durationMs) } : {}),
        ...(safety ? { safetyShown: true } : {}),
      });
      saved.current = true;
      if (safety) {
        router.replace({ pathname: '/support', params: { next: c.id } });
      } else {
        feedback.success();
        const streak = selectStreak(useCheckins.getState());
        const firstToday = useCheckins.getState().items.filter((i) => i.day === c.day).length === 1;
        playUiSound(firstToday && STREAK_MILESTONES.includes(streak) ? 'streak' : 'complete');
        router.replace({ pathname: '/result', params: { id: c.id } });
      }
    } catch {
      setError(t('checkin.saveError'));
      setSaving(false);
    }
  };

  const progressStyle = useAnimatedStyle(() => ({
    width: withTiming(`${((step + 1) / STEPS) * 100}%`, { duration: motion.slow }),
  }));

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <View style={styles.footerRow}>
          {step > 0 && (
            <Button variant="ghost" label={t('common.back')} onPress={() => goTo(step - 1)} style={styles.backBtn} />
          )}
          <Button
            style={styles.flex}
            label={step === STEPS - 1 ? (saving ? t('checkin.saving') : t('checkin.finish')) : t('common.next')}
            onPress={() => (step === STEPS - 1 ? void finish() : goTo(step + 1))}
            disabled={!answered}
            loading={saving}
          />
        </View>
      }
    >
      <View style={styles.top}>
        <PressableScale
          accessibilityLabel={t('checkin.close')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          style={[styles.close, { backgroundColor: colors.surfaceAlt }]}
        >
          <Icon name="close" color={colors.text} size={20} />
        </PressableScale>
        <View style={styles.progressWrap}>
          <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
            {t('checkin.progress', { current: step + 1, total: STEPS })}
          </AppText>
          <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
            <Animated.View style={[styles.bar, { backgroundColor: colors.primary }, progressStyle]} />
          </View>
        </View>
      </View>

      <Animated.View
        key={step}
        entering={FadeInRight.duration(motion.slow)}
        exiting={FadeOutLeft.duration(motion.fast)}
        style={styles.body}
      >
        {step === 0 && (
          <>
            <Question title={t('checkin.moodQ')} hint={t('checkin.moodHint')} />
            <MoodPicker
              value={mood}
              onChange={(m) => {
                setMood(m);
                autoAdvance();
              }}
            />
          </>
        )}

        {step === 1 && (
          <>
            <Question title={t('checkin.sleepQ')} />
            <View accessibilityRole="radiogroup" accessibilityLabel={t('checkin.sleepQ')} style={styles.options}>
              {(
                [
                  ['poor', 'checkin.sleepPoor', 'moon'],
                  ['okay', 'checkin.sleepOkay', 'moon'],
                  ['good', 'checkin.sleepGood', 'sun'],
                ] as const
              ).map(([value, key, icon]) => (
                <Option
                  key={value}
                  icon={icon as IconName}
                  label={t(key)}
                  selected={sleep === value}
                  onPress={() => {
                    setSleep(value);
                    autoAdvance();
                  }}
                  dots={value === 'poor' ? 1 : value === 'okay' ? 2 : 3}
                />
              ))}
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Question title={t('checkin.stressQ')} hint={t('checkin.stressHint')} />
            <StressScale
              value={stress}
              onChange={(s) => {
                setStress(s);
                autoAdvance();
              }}
            />
          </>
        )}

        {step === 3 && (
          <>
            <Question title={t('checkin.noteQ')} hint={t('checkin.noteHint')} />
            <TextInput
              value={note}
              onChangeText={(v) => setNote(v.slice(0, NOTE_MAX))}
              placeholder={t('checkin.notePlaceholder')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('checkin.noteQ')}
              accessibilityHint={t('checkin.noteHint')}
              multiline
              maxLength={NOTE_MAX}
              textAlignVertical="top"
              maxFontSizeMultiplier={maxFontScale}
              style={[
                styles.note,
                {
                  color: colors.text,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  fontFamily: font('regular'),
                  fontSize: typeScale.body.size,
                  lineHeight: typeScale.body.lineHeight,
                },
              ]}
            />
            <AppText variant="caption" color="textMuted" align="right">
              {t('checkin.noteCount', { count: note.length, max: NOTE_MAX })}
            </AppText>

            {concern && (
              <Card tone="careTint" style={styles.concern} accessibilityLiveRegion="polite">
                <AppText variant="bodyStrong" color="onCareTint">
                  {pick(safetyMessages.inlineNotice, lang)}
                </AppText>
                <Button
                  variant="care"
                  icon="phone"
                  label={t('support.callTeleManas')}
                  onPress={() => void callNumber(HELPLINES.teleManas)}
                />
              </Card>
            )}

            <VoiceNote value={voice} onChange={setVoice} />
            {error && (
              <AppText variant="label" color="care" accessibilityRole="alert">
                {error}
              </AppText>
            )}
          </>
        )}
      </Animated.View>
    </Screen>
  );
}

function Question({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.question}>
      <AppText variant="title">{title}</AppText>
      {hint ? <AppText color="textMuted">{hint}</AppText> : null}
    </View>
  );
}

function Option({
  icon,
  label,
  selected,
  onPress,
  dots,
}: {
  icon: IconName;
  label: string;
  selected: boolean;
  onPress: () => void;
  dots: number;
}) {
  const { colors, shadow } = useTheme();
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={[styles.option, { backgroundColor: selected ? colors.primary : colors.surface }, !selected && shadow.soft]}
    >
      <View style={[styles.optionIcon, { backgroundColor: selected ? 'rgba(255,255,255,0.18)' : colors.primaryTint }]}>
        <Icon name={icon} color={selected ? colors.onPrimary : colors.onPrimaryTint} />
      </View>
      <AppText variant="bodyStrong" color={selected ? 'onPrimary' : 'text'} style={styles.flex}>
        {label}
      </AppText>
      <View style={styles.dots}>
        {[1, 2, 3].map((d) => (
          <View
            key={d}
            style={[
              styles.dot,
              {
                backgroundColor:
                  d <= dots
                    ? selected
                      ? colors.onPrimary
                      : colors.primary
                    : selected
                      ? 'rgba(255,255,255,0.3)'
                      : colors.border,
              },
            ]}
          />
        ))}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  close: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrap: { flex: 1, gap: 6 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
  body: { gap: spacing.lg, paddingTop: spacing.md },
  question: { gap: spacing.xs },
  options: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.card,
    padding: spacing.md,
    minHeight: 72,
  },
  optionIcon: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  note: {
    minHeight: 140,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  concern: { gap: spacing.sm },
  footerRow: { flexDirection: 'row', gap: spacing.sm },
  backBtn: { minWidth: 100 },
});
