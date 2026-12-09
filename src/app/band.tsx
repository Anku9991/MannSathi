/**
 * Companion band: choose where band data comes from (demo / Health Connect / Apple Health / off),
 * run the read-only permission flow, and see the current readings with a plain explanation.
 */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DemoBadge } from '@/components/DemoBadge';
import { Icon, type IconName } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { hoursMinutes, Metric } from '@/components/band/BandCard';
import { StressChip } from '@/components/band/StressChip';
import { bandMessages, pick } from '@/content/messages';
import type { HealthSourceId } from '@/health';
import { realSourceForDevice, useHealth, type BandStatus } from '@/store/health';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';
import { formatTime } from '@/utils/time';

type Choice = HealthSourceId | 'none';

export default function Band() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const source = useSettings((s) => s.healthSource);
  const status = useHealth((s) => s.status);
  const snapshot = useHealth((s) => s.snapshot);
  const [notice, setNotice] = useState<BandStatus | null>(null);
  const [busy, setBusy] = useState<Choice | null>(null);
  const real = realSourceForDevice();

  useEffect(() => {
    void useHealth.getState().refresh();
  }, []);

  const choices: { id: Choice; icon: IconName; label: string; hint: string }[] = [
    { id: 'demo', icon: 'sparkle', label: t('band.sourceDemo'), hint: t('band.sourceDemoHint') },
    ...(real === 'healthConnect'
      ? [
          {
            id: 'healthConnect' as const,
            icon: 'band' as const,
            label: t('band.sourceHealthConnect'),
            hint: t('band.sourceHealthConnectHint'),
          },
        ]
      : []),
    ...(real === 'healthKit'
      ? [
          {
            id: 'healthKit' as const,
            icon: 'heart' as const,
            label: t('band.sourceHealthKit'),
            hint: t('band.sourceHealthKitHint'),
          },
        ]
      : []),
    { id: 'none', icon: 'close', label: t('band.sourceOff'), hint: t('band.sourceOffHint') },
  ];

  const choose = async (id: Choice) => {
    if (busy) return;
    setNotice(null);
    setBusy(id);
    feedback.tap();
    const result = await useHealth.getState().connect(id);
    setBusy(null);
    if (result === 'unavailable' || result === 'denied' || result === 'error') setNotice(result);
    else feedback.success();
  };

  const stress = snapshot?.stress ?? null;
  const updated = snapshot ? new Date(snapshot.updatedAt) : null;

  return (
    <Screen>
      <ScreenHeader title={t('band.title')} />
      <AppText color="textMuted">{t('band.subtitle')}</AppText>

      {source !== 'none' && (
        <Card style={styles.card}>
          <View style={styles.row}>
            <AppText variant="heading" style={styles.flex} accessibilityRole="header">
              {t('band.cardTitle')}
            </AppText>
            {source === 'demo' && <DemoBadge />}
          </View>
          {status === 'loading' && !snapshot ? (
            <View style={styles.row}>
              <ActivityIndicator color={colors.primary} />
              <AppText color="textMuted">{t('band.loading')}</AppText>
            </View>
          ) : status === 'error' ? (
            <AppText color="textMuted">{t('band.error')}</AppText>
          ) : (
            <>
              <StressChip level={stress?.level ?? null} />
              {stress && <AppText>{pick(bandMessages[stress.level], lang)}</AppText>}
              <View style={styles.metrics}>
                <Metric
                  icon="moon"
                  label={t('band.sleep')}
                  value={
                    snapshot?.lastNight
                      ? t('band.sleepValue', hoursMinutes(snapshot.lastNight.asleepMinutes))
                      : t('band.noValue')
                  }
                />
                <Metric
                  icon="heart"
                  label={t('band.restingHr')}
                  value={snapshot?.restingHr ? t('band.bpm', { value: snapshot.restingHr }) : t('band.noValue')}
                />
              </View>
              <View style={styles.metrics}>
                <Metric
                  icon="heart"
                  label={t('band.latestHr')}
                  value={snapshot?.latestHr ? t('band.bpm', { value: snapshot.latestHr }) : t('band.noValue')}
                />
                <Metric
                  icon="wave"
                  label={t('band.hrvRecent')}
                  value={stress ? t('band.ms', { value: stress.recentMs }) : t('band.noValue')}
                />
              </View>
              {stress && (
                <AppText variant="caption" color="textMuted">
                  {t('band.hrvRecent')}: {t('band.ms', { value: stress.recentMs })} · {t('band.hrvBaseline')}:{' '}
                  {t('band.ms', { value: stress.baselineMs })}
                </AppText>
              )}
              <View style={styles.row}>
                {updated && (
                  <AppText variant="caption" color="textMuted" style={styles.flex}>
                    {t('band.updated', { time: formatTime(updated.getHours(), updated.getMinutes(), lang) })}
                  </AppText>
                )}
                <Button
                  variant="ghost"
                  size="md"
                  label={t('band.refresh')}
                  loading={status === 'loading'}
                  onPress={() => void useHealth.getState().refresh(true)}
                />
              </View>
            </>
          )}
        </Card>
      )}

      <View style={styles.section}>
        <AppText variant="label" color="textMuted" accessibilityRole="header" style={styles.sectionTitle}>
          {t('band.source')}
        </AppText>
        <Card style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t('band.source')}>
          {choices.map((c) => {
            const selected = source === c.id;
            return (
              <PressableScale
                key={c.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, busy: busy === c.id }}
                accessibilityLabel={`${c.label}. ${c.hint}`}
                onPress={() => void choose(c.id)}
                pressedScale={0.99}
                style={[styles.choice, selected && { backgroundColor: colors.primaryTint }]}
              >
                <Icon name={c.icon} color={selected ? colors.onPrimaryTint : colors.primary} />
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" color={selected ? 'onPrimaryTint' : 'text'}>
                    {c.label}
                  </AppText>
                  <AppText variant="caption" color={selected ? 'onPrimaryTint' : 'textMuted'}>
                    {c.hint}
                  </AppText>
                </View>
                {busy === c.id ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <View style={[styles.radio, { borderColor: selected ? colors.primary : colors.border }]}>
                    {selected && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
                  </View>
                )}
              </PressableScale>
            );
          })}
        </Card>
        {notice && (
          <AppText variant="label" color="care" accessibilityRole="alert">
            {t(`band.${notice}`)}
          </AppText>
        )}
      </View>

      <Card tone="surfaceAlt" elevated={false} style={styles.card}>
        <View style={styles.row}>
          <Icon name="lock" color={colors.primary} size={20} />
          <AppText variant="bodyStrong">{t('band.permTitle')}</AppText>
        </View>
        <AppText variant="label" color="textMuted">
          {t('band.permBody')}
        </AppText>
        {Platform.OS === 'web' && (
          <AppText variant="caption" color="textMuted">
            {t('band.unavailable')}
          </AppText>
        )}
      </Card>

      <Card tone="surfaceAlt" elevated={false} style={styles.card}>
        <View style={styles.row}>
          <Icon name="info" color={colors.primary} size={20} />
          <AppText variant="bodyStrong">{t('band.howTitle')}</AppText>
        </View>
        <AppText variant="label" color="textMuted">
          {t('band.howBody')}
        </AppText>
        <AppText variant="label" color="textMuted">
          {pick(bandMessages.note, lang)}
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  metrics: { flexDirection: 'row', gap: spacing.sm },
  section: { gap: spacing.xs },
  sectionTitle: { paddingHorizontal: spacing.xxs, textTransform: 'uppercase', letterSpacing: 0.6 },
  choices: { padding: spacing.xs, gap: 2 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget + 12,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
});
