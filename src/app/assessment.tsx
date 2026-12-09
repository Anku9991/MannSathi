import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import {
  ANSWER_POINTS,
  ASSESSMENT_QUESTIONS,
  evaluateAssessment,
  generateOpdToken,
  isValidPhone,
  type AssessmentAnswers,
  type QuestionId,
} from '@/logic/assessment';
import { checkNoteSafety } from '@/logic/safety';
import {
  useAssessments,
  type GenderOption,
  type VisitType,
} from '@/store/assessments';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, motion, radius, spacing, touchTarget, typeScale } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';

const TOTAL_QUESTIONS = ASSESSMENT_QUESTIONS.length;
const TOTAL_STEPS = TOTAL_QUESTIONS + 1; // Step 0 = details, Steps 1..8 = questions

const GENDERS: GenderOption[] = ['male', 'female', 'other', 'preferNot'];
const VISIT_TYPES: VisitType[] = ['opd', 'attendant', 'walkIn', 'staff'];

export default function Assessment() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const addAssessment = useAssessments((s) => s.add);
  const hospitalName = useSettings((s) => s.hospitalName);
  const psychiatryDepartment = useSettings((s) => s.psychiatryDepartment);

  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState('');
  const [ageText, setAgeText] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<GenderOption>('preferNot');
  const [visitType, setVisitType] = useState<VisitType>('opd');
  const [uhid, setUhid] = useState('');
  const [note, setNote] = useState('');
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Partial<AssessmentAnswers>>({});
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    },
    [],
  );

  const progressStyle = useAnimatedStyle(() => ({
    width: withTiming(`${((step + 1) / TOTAL_STEPS) * 100}%`, { duration: motion.slow }),
  }));

  const currentQuestion = step > 0 ? ASSESSMENT_QUESTIONS[step - 1] : null;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const validateDetails = (): number | null => {
    const cleanName = fullName.trim();
    const ageNum = Number.parseInt(ageText.trim(), 10);
    if (!cleanName || Number.isNaN(ageNum) || ageNum < 5 || ageNum > 110 || !isValidPhone(phone)) {
      setDetailsError(t('assessment.validationDetails'));
      return null;
    }
    setDetailsError(null);
    return ageNum;
  };

  const goBack = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (step > 0) {
      setStep((s) => s - 1);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/kiosk');
    }
  };

  const goNext = () => {
    if (step === 0) {
      if (validateDetails() !== null) {
        feedback.tap();
        setStep(1);
      }
      return;
    }
    if (step < TOTAL_STEPS - 1) {
      if (currentAnswer !== undefined) setStep((s) => s + 1);
      return;
    }
    submitAssessment();
  };

  const selectOption = (qId: QuestionId, points: number) => {
    feedback.tap();
    setAnswers((prev) => ({ ...prev, [qId]: points }));
    if (step < TOTAL_STEPS - 1) {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => {
        setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
      }, 260);
    }
  };

  const submitAssessment = () => {
    const ageNum = validateDetails();
    if (ageNum === null) {
      setStep(0);
      return;
    }
    // Ensure every question has a numeric score
    const completeAnswers = ASSESSMENT_QUESTIONS.reduce((acc, q) => {
      acc[q.id] = answers[q.id] ?? 0;
      return acc;
    }, {} as AssessmentAnswers);

    const evaluation = evaluateAssessment(completeAnswers);
    const trimmedNote = note.trim();
    const safety = trimmedNote ? checkNoteSafety(trimmedNote).concern : false;

    const record = addAssessment({
      patient: {
        fullName: fullName.trim().slice(0, 60),
        age: ageNum,
        gender,
        phone: phone.trim().slice(0, 20),
        visitType,
        ...(uhid.trim() ? { uhid: uhid.trim().slice(0, 30) } : {}),
        ...(trimmedNote ? { note: trimmedNote } : {}),
      },
      answers: completeAnswers,
      score: evaluation.score,
      band: evaluation.band,
      needsPsychiatryConsult: evaluation.needsPsychiatryConsult,
      domains: evaluation.domains,
      focusAreas: evaluation.focusAreas,
      // Auto-assign a priority token slug when < 70 so consultation screen is immediately ready
      ...(evaluation.needsPsychiatryConsult
        ? {
            booking: {
              token: generateOpdToken(),
              department: psychiatryDepartment,
              preferredDay: 'today',
              slot: 'morning',
              mode: 'inPerson',
              bookedAt: 0, // 0 indicates pending patient slot confirmation
            },
          }
        : {}),
    });

    feedback.success();

    if (safety) {
      router.replace({
        pathname: '/support',
        params: {
          redirect: evaluation.needsPsychiatryConsult ? 'consultation' : 'assessment-result',
          assessmentId: record.id,
        },
      });
      return;
    }

    if (evaluation.needsPsychiatryConsult) {
      // Score < 70: directly redirect to Psychiatry consultation
      router.replace({ pathname: '/consultation', params: { id: record.id } });
    } else {
      router.replace({ pathname: '/assessment-result', params: { id: record.id } });
    }
  };

  const isLastStep = step === TOTAL_STEPS - 1;
  const canContinue = step === 0 ? true : currentAnswer !== undefined;

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <View style={styles.footerRow}>
          <Button variant="ghost" label={t('common.back')} onPress={goBack} style={styles.backBtn} />
          <Button
            label={
              step === 0
                ? t('assessment.startQuestions')
                : isLastStep
                  ? t('assessment.seeScore')
                  : t('common.continue')
            }
            disabled={!canContinue}
            onPress={goNext}
            style={styles.flex}
          />
        </View>
      }
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/kiosk'))}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
          >
            <Icon name="close" color={colors.text} size={20} />
          </PressableScale>
          <View style={styles.flex}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {t('assessment.header')}
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {hospitalName}
            </AppText>
          </View>
          <AppText variant="label" color="primary">
            {step === 0
              ? t('assessment.detailsStep')
              : t('assessment.questionStep', { current: step, total: TOTAL_QUESTIONS })}
          </AppText>
        </View>
        <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
          <Animated.View style={[styles.bar, { backgroundColor: colors.primary }, progressStyle]} />
        </View>
      </View>

      <Animated.View
        key={step}
        entering={FadeInRight.duration(motion.fast)}
        exiting={FadeOutLeft.duration(motion.fast)}
        style={styles.body}
      >
        {step === 0 ? (
          <View style={styles.form}>
            <View style={styles.sectionIntro}>
              <AppText variant="title">{t('assessment.detailsTitle')}</AppText>
              <AppText color="textMuted">{t('assessment.detailsBody')}</AppText>
            </View>

            <Card style={styles.formCard}>
              <AppText variant="label">{t('assessment.nameLabel')} *</AppText>
              <TextInput
                value={fullName}
                onChangeText={(v) => {
                  setFullName(v);
                  if (detailsError) setDetailsError(null);
                }}
                placeholder={t('assessment.namePlaceholder')}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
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

              <View style={styles.twoCol}>
                <View style={styles.ageCol}>
                  <AppText variant="label">{t('assessment.ageLabel')} *</AppText>
                  <TextInput
                    value={ageText}
                    onChangeText={(v) => {
                      setAgeText(v.replace(/[^0-9]/g, ''));
                      if (detailsError) setDetailsError(null);
                    }}
                    placeholder={t('assessment.agePlaceholder')}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    maxLength={3}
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
                </View>

                <View style={styles.flex}>
                  <AppText variant="label">{t('assessment.phoneLabel')} *</AppText>
                  <TextInput
                    value={phone}
                    onChangeText={(v) => {
                      setPhone(v);
                      if (detailsError) setDetailsError(null);
                    }}
                    placeholder={t('assessment.phonePlaceholder')}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="phone-pad"
                    maxLength={15}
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
                </View>
              </View>

              <AppText variant="label">{t('assessment.genderLabel')}</AppText>
              <View style={styles.chipWrap}>
                {GENDERS.map((g) => {
                  const active = gender === g;
                  return (
                    <PressableScale
                      key={g}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        feedback.tap();
                        setGender(g);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primaryTint : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <AppText variant="label" color={active ? 'onPrimaryTint' : 'text'}>
                        {t(`assessment.genders.${g}`)}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>

              <AppText variant="label">{t('assessment.visitTypeLabel')}</AppText>
              <View style={styles.chipWrap}>
                {VISIT_TYPES.map((vt) => {
                  const active = visitType === vt;
                  return (
                    <PressableScale
                      key={vt}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        feedback.tap();
                        setVisitType(vt);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primaryTint : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <AppText variant="label" color={active ? 'onPrimaryTint' : 'text'}>
                        {t(`assessment.visitTypes.${vt}`)}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>

              <AppText variant="label">{t('assessment.uhidLabel')}</AppText>
              <TextInput
                value={uhid}
                onChangeText={setUhid}
                placeholder={t('assessment.uhidPlaceholder')}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                maxLength={30}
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

            {detailsError ? (
              <Card tone="careTint" accessibilityRole="alert">
                <AppText variant="label" color="onCareTint">
                  {detailsError}
                </AppText>
              </Card>
            ) : null}

            <AppText variant="caption" color="textMuted" align="center">
              {t('assessment.thresholdHint')}
            </AppText>
          </View>
        ) : currentQuestion ? (
          <View style={styles.questionWrap}>
            <View style={[styles.domainPill, { backgroundColor: colors.primaryTint }]}>
              <AppText variant="caption" color="onPrimaryTint">
                {t(`assessment.domains.${currentQuestion.domain}`)}
              </AppText>
            </View>
            <AppText variant="title" accessibilityRole="header">
              {t(`assessment.questions.${currentQuestion.id}.prompt`)}
            </AppText>

            <View style={styles.optionsList}>
              {ANSWER_POINTS.map((pts) => {
                const selected = currentAnswer === pts;
                return (
                  <PressableScale
                    key={pts}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => selectOption(currentQuestion.id, pts)}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: selected ? colors.primaryTint : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.radioDot,
                        {
                          borderColor: selected ? colors.primary : colors.textMuted,
                          backgroundColor: selected ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      {selected ? <Icon name="check" color={colors.onPrimary} size={14} /> : null}
                    </View>
                    <AppText
                      variant="bodyStrong"
                      color={selected ? 'onPrimaryTint' : 'text'}
                      style={styles.flex}
                    >
                      {t(`assessment.questions.${currentQuestion.id}.o${pts}`)}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>

            {isLastStep && (
              <Card style={styles.noteCard}>
                <AppText variant="label">{t('assessment.noteLabel')}</AppText>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={t('assessment.notePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  maxLength={300}
                  maxFontSizeMultiplier={maxFontScale}
                  style={[
                    styles.noteInput,
                    {
                      color: colors.text,
                      backgroundColor: colors.surfaceAlt,
                      fontFamily: font('regular'),
                      fontSize: typeScale.body.size,
                    },
                  ]}
                />
              </Card>
            )}
          </View>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: spacing.sm },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  closeBtn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 3 },
  body: { gap: spacing.lg },
  form: { gap: spacing.md },
  sectionIntro: { gap: spacing.xs },
  formCard: { gap: spacing.sm },
  input: {
    minHeight: touchTarget + 6,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
  },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  ageCol: { width: 110, gap: spacing.xxs },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionWrap: { gap: spacing.md },
  domainPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.pill,
  },
  optionsList: { gap: spacing.sm },
  optionCard: {
    minHeight: touchTarget + 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  radioDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteCard: { gap: spacing.xs },
  noteInput: {
    minHeight: 84,
    borderRadius: radius.sm,
    padding: spacing.md,
    textAlignVertical: 'top',
  },
  footerRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  backBtn: { minWidth: 100 },
});
