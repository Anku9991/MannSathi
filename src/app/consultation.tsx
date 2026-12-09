import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ScoreRing } from '@/components/ScoreRing';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  evaluateAssessment,
  generateOpdToken,
  isValidPhone,
  type AssessmentAnswers,
} from '@/logic/assessment';
import {
  useAssessments,
  type ConsultationMode,
  type ConsultationSlot,
  type PreferredDay,
} from '@/store/assessments';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, radius, spacing, touchTarget, typeScale } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';
import { HELPLINES, callNumber } from '@/utils/phone';

const DAYS: PreferredDay[] = ['today', 'tomorrow'];
const SLOTS: ConsultationSlot[] = ['morning', 'afternoon', 'evening'];
const MODES: ConsultationMode[] = ['inPerson', 'teleConsult'];

const WALKIN_PLACEHOLDER_ANSWERS: AssessmentAnswers = {
  q1_mood: 1,
  q2_interest: 1,
  q3_calm: 1,
  q4_sleep: 1,
  q5_energy: 1,
  q6_focus: 1,
  q7_overwhelm: 1,
  q8_support: 1,
};

/**
 * Psychiatry Consultation screen.
 * Automatically reached when a visitor's mental health check score is below 70,
 * or opened directly for OPD booking.
 */
export default function Consultation() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const items = useAssessments((s) => s.items);
  const addAssessment = useAssessments((s) => s.add);
  const attachBooking = useAssessments((s) => s.attachBooking);

  const hospitalName = useSettings((s) => s.hospitalName);
  const psychiatryDepartment = useSettings((s) => s.psychiatryDepartment);
  const psychiatryLocation = useSettings((s) => s.psychiatryLocation);
  const psychiatryHours = useSettings((s) => s.psychiatryHours);
  const psychiatryPhone = useSettings((s) => s.psychiatryPhone);
  const kioskMode = useSettings((s) => s.kioskMode);

  const [createdId, setCreatedId] = useState<string | undefined>(id);
  const record = useMemo(
    () => (createdId ? items.find((item) => item.id === createdId) : undefined),
    [items, createdId],
  );

  // Walk-in fields when opening /consultation directly without a screening record
  const [walkName, setWalkName] = useState('');
  const [walkAge, setWalkAge] = useState('');
  const [walkPhone, setWalkPhone] = useState('');
  const [walkError, setWalkError] = useState<string | null>(null);

  const [preferredDay, setPreferredDay] = useState<PreferredDay>(
    record?.booking?.preferredDay ?? 'today',
  );
  const [slot, setSlot] = useState<ConsultationSlot>(record?.booking?.slot ?? 'morning');
  const [mode, setMode] = useState<ConsultationMode>(record?.booking?.mode ?? 'inPerson');

  const isConfirmed = Boolean(record?.booking && record.booking.bookedAt > 0);
  const isScoreRedirect = Boolean(record && record.score < 70);
  const finishRoute = kioskMode ? '/kiosk' : '/home';

  const confirmConsultation = () => {
    if (record) {
      feedback.success();
      attachBooking(record.id, {
        token: record.booking?.token ?? generateOpdToken(),
        department: psychiatryDepartment,
        preferredDay,
        slot,
        mode,
        bookedAt: Date.now(),
      });
      return;
    }

    const ageNum = Number.parseInt(walkAge.trim(), 10);
    if (!walkName.trim() || Number.isNaN(ageNum) || ageNum < 5 || ageNum > 110 || !isValidPhone(walkPhone)) {
      setWalkError(t('consultation.walkInValidation'));
      return;
    }
    setWalkError(null);
    feedback.success();

    const evalPlaceholder = evaluateAssessment(WALKIN_PLACEHOLDER_ANSWERS);
    const created = addAssessment({
      patient: {
        fullName: walkName.trim().slice(0, 60),
        age: ageNum,
        gender: 'preferNot',
        phone: walkPhone.trim().slice(0, 20),
        visitType: 'walkIn',
      },
      answers: WALKIN_PLACEHOLDER_ANSWERS,
      score: evalPlaceholder.score,
      band: evalPlaceholder.band,
      needsPsychiatryConsult: true,
      domains: evalPlaceholder.domains,
      focusAreas: evalPlaceholder.focusAreas,
      booking: {
        token: generateOpdToken(),
        department: psychiatryDepartment,
        preferredDay,
        slot,
        mode,
        bookedAt: Date.now(),
      },
    });
    setCreatedId(created.id);
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <Button
          variant={isConfirmed ? 'primary' : 'ghost'}
          label={kioskMode ? t('consultation.nextVisitor') : t('consultation.doneHome')}
          onPress={() => router.replace(finishRoute)}
        />
      }
    >
      <ScreenHeader
        title={t('consultation.title')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace(finishRoute))}
      />

      <Animated.View entering={FadeInDown.duration(280)}>
        <Card tone={isScoreRedirect ? 'careTint' : 'primaryTint'} style={styles.heroCard}>
          <View
            style={[
              styles.badge,
              { backgroundColor: isScoreRedirect ? colors.care : colors.primary },
            ]}
          >
            <AppText
              variant="caption"
              color={isScoreRedirect ? 'onCare' : 'onPrimary'}
            >
              {record
                ? t('consultation.redirectBadge', { score: record.score })
                : t('consultation.walkInBadge')}
            </AppText>
          </View>

          {record ? (
            <View style={styles.scoreWrap}>
              <ScoreRing score={record.score} size={132} tone={record.score < 70 ? 'care' : 'primary'} />
            </View>
          ) : null}

          <AppText
            variant="title"
            color={isScoreRedirect ? 'onCareTint' : 'onPrimaryTint'}
            align="center"
            accessibilityRole="header"
          >
            {record ? t('consultation.redirectHeadline') : t('consultation.walkInHeadline')}
          </AppText>
          <AppText
            color={isScoreRedirect ? 'onCareTint' : 'onPrimaryTint'}
            align="center"
          >
            {record
              ? t('consultation.redirectBody', {
                  name: record.patient.fullName,
                  score: record.score,
                  department: psychiatryDepartment,
                  hospital: hospitalName,
                })
              : t('consultation.walkInBody', {
                  department: psychiatryDepartment,
                  hospital: hospitalName,
                })}
          </AppText>

          {record && record.focusAreas.length > 0 ? (
            <View style={styles.focusBox}>
              <AppText variant="caption" color={isScoreRedirect ? 'onCareTint' : 'onPrimaryTint'}>
                {t('consultation.focusAreasLabel')}{' '}
                {record.focusAreas.map((d) => t(`assessment.domains.${d}`)).join(' · ')}
              </AppText>
            </View>
          ) : null}
        </Card>
      </Animated.View>

      {isConfirmed && record?.booking ? (
        <Animated.View entering={FadeInDown.duration(300)}>
          <Card tone="primary" style={styles.tokenCard}>
            <View style={styles.row}>
              <Icon name="check" color={colors.onPrimary} size={22} />
              <AppText variant="heading" color="onPrimary">
                {t('consultation.confirmedTitle')}
              </AppText>
            </View>
            <View style={[styles.tokenBox, { backgroundColor: colors.surface }]}>
              <AppText variant="caption" color="textMuted">
                {t('consultation.tokenLabel')}
              </AppText>
              <AppText variant="display" color="primary">
                {record.booking.token}
              </AppText>
              <AppText variant="bodyStrong" align="center">
                {record.patient.fullName} · {record.patient.age} yrs · {record.patient.phone}
              </AppText>
              <AppText variant="label" color="textMuted" align="center">
                {t(`consultation.days.${record.booking.preferredDay}`)} ·{' '}
                {t(`consultation.slots.${record.booking.slot}`)} ·{' '}
                {t(`consultation.modes.${record.booking.mode}`)}
              </AppText>
            </View>
            <AppText color="onPrimary" align="center">
              {t('consultation.confirmedHint', {
                location: psychiatryLocation,
                phone: record.patient.phone,
              })}
            </AppText>
          </Card>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeInDown.delay(80).duration(300)}>
          <Card style={styles.card}>
            <AppText variant="heading">{t('consultation.bookingTitle')}</AppText>

            {!record ? (
              <View style={styles.walkInForm}>
                <AppText variant="label">{t('assessment.nameLabel')} *</AppText>
                <TextInput
                  value={walkName}
                  onChangeText={(v) => {
                    setWalkName(v);
                    if (walkError) setWalkError(null);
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
                      value={walkAge}
                      onChangeText={(v) => {
                        setWalkAge(v.replace(/[^0-9]/g, ''));
                        if (walkError) setWalkError(null);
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
                      value={walkPhone}
                      onChangeText={(v) => {
                        setWalkPhone(v);
                        if (walkError) setWalkError(null);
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

                {walkError ? (
                  <Card tone="careTint" accessibilityRole="alert">
                    <AppText variant="label" color="onCareTint">
                      {walkError}
                    </AppText>
                  </Card>
                ) : null}
              </View>
            ) : null}

            <AppText variant="label">{t('consultation.dayLabel')}</AppText>
            <View style={styles.chipRow}>
              {DAYS.map((d) => {
                const active = preferredDay === d;
                return (
                  <PressableScale
                    key={d}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      feedback.tap();
                      setPreferredDay(d);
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
                      {t(`consultation.days.${d}`)}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>

            <AppText variant="label">{t('consultation.slotLabel')}</AppText>
            <View style={styles.chipRow}>
              {SLOTS.map((s) => {
                const active = slot === s;
                return (
                  <PressableScale
                    key={s}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      feedback.tap();
                      setSlot(s);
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
                      {t(`consultation.slots.${s}`)}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>

            <AppText variant="label">{t('consultation.modeLabel')}</AppText>
            <View style={styles.chipRow}>
              {MODES.map((m) => {
                const active = mode === m;
                return (
                  <PressableScale
                    key={m}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      feedback.tap();
                      setMode(m);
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
                      {t(`consultation.modes.${m}`)}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>

            <Button
              variant={isScoreRedirect ? 'care' : 'primary'}
              icon="hospital"
              label={t('consultation.confirmCta')}
              onPress={confirmConsultation}
            />
          </Card>
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.delay(140).duration(300)}>
        <Card style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.bubble, { backgroundColor: colors.primaryTint }]}>
              <Icon name="hospital" color={colors.onPrimaryTint} />
            </View>
            <View style={styles.flex}>
              <AppText variant="heading">{t('consultation.deptCardTitle')}</AppText>
              <AppText variant="caption" color="textMuted">
                {hospitalName}
              </AppText>
            </View>
          </View>
          <DetailRow label={t('consultation.locationLabel')} value={psychiatryLocation} />
          <DetailRow label={t('consultation.hoursLabel')} value={psychiatryHours} />
          <DetailRow label={t('consultation.phoneLabel')} value={psychiatryPhone} />
          <Button
            variant="secondary"
            icon="phone"
            label={t('consultation.callDesk')}
            onPress={() => void callNumber(psychiatryPhone)}
          />
          <Button
            variant="ghost"
            icon="phone"
            label={t('consultation.callTeleManas')}
            onPress={() => void callNumber(HELPLINES.teleManas)}
          />
          <Button
            variant="ghost"
            icon="breathe"
            label={t('consultation.breatheWhileWaiting')}
            onPress={() => router.push('/breathe')}
          />
        </Card>
      </Animated.View>
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroCard: { alignItems: 'center', gap: spacing.sm },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.pill,
  },
  scoreWrap: { paddingVertical: spacing.xs },
  focusBox: { paddingTop: spacing.xxs },
  tokenCard: { gap: spacing.md, alignItems: 'center' },
  tokenBox: {
    width: '100%',
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  card: { gap: spacing.sm },
  walkInForm: { gap: spacing.sm },
  input: {
    minHeight: touchTarget + 6,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
  },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  ageCol: { width: 110, gap: spacing.xxs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bubble: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailRow: { gap: 2 },
});
