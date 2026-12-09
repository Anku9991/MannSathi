import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons/Icon';
import { ScoreRing } from '@/components/ScoreRing';
import { Screen } from '@/components/Screen';
import type { AssessmentDomain } from '@/logic/assessment';
import { useAssessments } from '@/store/assessments';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';

const DOMAINS: AssessmentDomain[] = ['moodAndOutlook', 'calmAndStress', 'sleepAndEnergy'];

/**
 * Result screen for visitors whose screening score is 70 or above.
 * Scores below 70 are redirected straight to /consultation.
 */
export default function AssessmentResult() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const items = useAssessments((s) => s.items);
  const kioskMode = useSettings((s) => s.kioskMode);
  const record = useMemo(() => (id ? items.find((item) => item.id === id) : items[0]), [items, id]);

  if (!record) return <Redirect href={kioskMode ? '/kiosk' : '/home'} />;
  if (record.needsPsychiatryConsult) {
    return <Redirect href={{ pathname: '/consultation', params: { id: record.id } }} />;
  }

  const thriving = record.band === 'thriving';
  const finishRoute = kioskMode ? '/kiosk' : '/home';

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <Button
          label={kioskMode ? t('assessmentResult.nextVisitor') : t('assessmentResult.doneHome')}
          onPress={() => router.replace(finishRoute)}
        />
      }
    >
      <Animated.View entering={FadeInDown.duration(300)} style={styles.hero}>
        <AppText variant="caption" color="textMuted" align="center">
          {t('assessmentResult.patientLine', {
            name: record.patient.fullName,
            age: record.patient.age,
            phone: record.patient.phone,
          })}
        </AppText>
        <ScoreRing score={record.score} tone="primary" />
        <AppText variant="title" align="center" accessibilityRole="header">
          {thriving ? t('assessmentResult.bandThrivingTitle') : t('assessmentResult.bandSteadyTitle')}
        </AppText>
        <AppText color="textMuted" align="center">
          {thriving
            ? t('assessmentResult.bandThrivingBody', { score: record.score })
            : t('assessmentResult.bandSteadyBody', { score: record.score })}
        </AppText>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(90).duration(300)}>
        <Card style={styles.card}>
          <AppText variant="heading">{t('assessmentResult.breakdownTitle')}</AppText>
          {DOMAINS.map((domain) => {
            const val = record.domains[domain];
            return (
              <View key={domain} style={styles.domainRow}>
                <View style={styles.domainTop}>
                  <AppText variant="label">{t(`assessment.domains.${domain}`)}</AppText>
                  <AppText variant="label" color="primary">
                    {val} / 100
                  </AppText>
                </View>
                <View style={[styles.barTrack, { backgroundColor: colors.surfaceAlt }]}>
                  <View style={[styles.barFill, { width: `${val}%`, backgroundColor: colors.primary }]} />
                </View>
              </View>
            );
          })}
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(150).duration(300)} style={styles.section}>
        <AppText variant="heading">{t('assessmentResult.selfCareTitle')}</AppText>
        <Card
          onPress={() => router.push('/breathe')}
          accessibilityRole="button"
          style={styles.actionCard}
        >
          <View style={[styles.bubble, { backgroundColor: colors.primaryTint }]}>
            <Icon name="breathe" color={colors.onPrimaryTint} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{t('assessmentResult.breatheTitle')}</AppText>
            <AppText variant="label" color="textMuted" weight="regular">
              {t('assessmentResult.breatheBody')}
            </AppText>
          </View>
          <Icon name="chevronRight" color={colors.textMuted} size={20} />
        </Card>

        <Card
          onPress={() => router.push('/sounds')}
          accessibilityRole="button"
          style={styles.actionCard}
        >
          <View style={[styles.bubble, { backgroundColor: colors.primaryTint }]}>
            <Icon name="sounds" color={colors.onPrimaryTint} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{t('assessmentResult.soundsTitle')}</AppText>
            <AppText variant="label" color="textMuted" weight="regular">
              {t('assessmentResult.soundsBody')}
            </AppText>
          </View>
          <Icon name="chevronRight" color={colors.textMuted} size={20} />
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(210).duration(300)}>
        <Card tone="primaryTint" style={styles.card}>
          <AppText variant="bodyStrong" color="onPrimaryTint">
            {t('assessmentResult.consultCtaTitle')}
          </AppText>
          <AppText variant="label" color="onPrimaryTint" weight="regular">
            {t('assessmentResult.consultCtaBody')}
          </AppText>
          <Button
            variant="secondary"
            icon="hospital"
            label={t('assessmentResult.consultCtaButton')}
            onPress={() => router.push({ pathname: '/consultation', params: { id: record.id } })}
          />
        </Card>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
  card: { gap: spacing.md },
  domainRow: { gap: spacing.xxs + 2 },
  domainTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  section: { gap: spacing.sm },
  actionCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bubble: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
