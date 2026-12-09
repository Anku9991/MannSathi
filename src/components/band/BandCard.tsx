/** Home card: band stress level (calm / moderate / high), last night's sleep and resting heart rate. */
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { DemoBadge } from '@/components/DemoBadge';
import { Icon, type IconName } from '@/components/icons/Icon';
import { bandMessages, pick } from '@/content/messages';
import { useHealth } from '@/store/health';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { StressChip } from './StressChip';

export const hoursMinutes = (m: number) => ({ hours: Math.floor(m / 60), minutes: Math.round(m % 60) });

export function BandCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const source = useSettings((s) => s.healthSource);
  const lang = useSettings((s) => s.language);
  const status = useHealth((s) => s.status);
  const snapshot = useHealth((s) => s.snapshot);

  useEffect(() => {
    void useHealth.getState().refresh();
  }, [source]);

  if (source === 'none') return null;

  const stress = snapshot?.stress ?? null;
  const sleepText = snapshot?.lastNight
    ? t('band.sleepValue', hoursMinutes(snapshot.lastNight.asleepMinutes))
    : t('band.noValue');
  const hrText = snapshot?.restingHr ? t('band.bpm', { value: snapshot.restingHr }) : t('band.noValue');
  const summary = [
    stress ? `${t('band.stress')}: ${t(`band.stressLevels.${stress.level}`)}` : t('band.stressUnknown'),
    `${t('band.sleep')}: ${sleepText}`,
    `${t('band.restingHr')}: ${hrText}`,
    source === 'demo' ? t('common.demoData') : '',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Card
      onPress={() => router.push('/band')}
      accessibilityLabel={`${t('home.bandTitle')}. ${summary}`}
      accessibilityHint={t('band.open')}
      style={styles.card}
    >
      <View style={styles.head}>
        <Icon name="band" color={colors.primary} />
        <AppText variant="heading" style={styles.flex}>
          {t('home.bandTitle')}
        </AppText>
        {source === 'demo' && <DemoBadge />}
        <Icon name="chevronRight" color={colors.textMuted} size={20} />
      </View>

      {status === 'loading' && !snapshot ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <AppText color="textMuted">{t('band.loading')}</AppText>
        </View>
      ) : status === 'unavailable' || status === 'error' || status === 'denied' ? (
        <AppText color="textMuted">{t(`band.${status}`)}</AppText>
      ) : (
        <>
          <View style={styles.stressRow}>
            <StressChip level={stress?.level ?? null} />
            {stress ? (
              <AppText variant="label" color="textMuted" style={styles.grow}>
                {pick(bandMessages[stress.level], lang)}
              </AppText>
            ) : null}
          </View>
          <View style={styles.metrics}>
            <Metric icon="moon" label={t('band.sleep')} value={sleepText} />
            <Metric icon="heart" label={t('band.restingHr')} value={hrText} />
          </View>
          <AppText variant="caption" color="textMuted">
            {pick(bandMessages.note, lang)}
          </AppText>
        </>
      )}
    </Card>
  );
}

export function Metric({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.metric, { backgroundColor: colors.surfaceAlt }]}>
      <Icon name={icon} size={20} color={colors.primary} />
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  grow: { flexGrow: 1, flexShrink: 1, minWidth: 160 },
  loading: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  stressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  metrics: { flexDirection: 'row', gap: spacing.sm },
  metric: { flex: 1, borderRadius: radius.md, padding: spacing.sm, gap: 2 },
});
