/**
 * Calm / moderate / high pill. Each level has a different icon AND word, so it never relies
 * on colour; high uses the warm "care" colour rather than an alarming red.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/icons/Icon';
import type { StressLevel } from '@/logic/stress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

type Fg = 'onPrimaryTint' | 'text' | 'onCareTint' | 'textMuted';

export function StressChip({ level }: { level: StressLevel | null }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const look: Record<StressLevel | 'none', { bg: string; fg: Fg; icon: IconName }> = {
    calm: { bg: colors.primaryTint, fg: 'onPrimaryTint', icon: 'leaf' },
    moderate: { bg: colors.surfaceAlt, fg: 'text', icon: 'wave' },
    high: { bg: colors.careTint, fg: 'onCareTint', icon: 'breathe' },
    none: { bg: colors.surfaceAlt, fg: 'textMuted', icon: 'info' },
  };
  const s = look[level ?? 'none'];
  return (
    <View style={[styles.chip, { backgroundColor: s.bg }]}>
      <Icon name={s.icon} size={18} color={colors[s.fg]} />
      <AppText variant="label" weight="semibold" color={s.fg}>
        {level ? `${t('band.stress')}: ${t(`band.stressLevels.${level}`)}` : t('band.stressUnknown')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: spacing.xxs,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
});
