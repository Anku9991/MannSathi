import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { formatTime } from '@/utils/time';
import { AppText } from './AppText';
import { Icon } from './icons/Icon';
import { PressableScale } from './PressableScale';

interface Props {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
}

/** Simple, accessible time picker: one-hour and 15-minute steps. No native picker needed (works in Expo Go). */
export function TimeStepper({ hour, minute, onChange }: Props) {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const shift = (mins: number) => {
    const total = (((hour * 60 + minute + mins) % 1440) + 1440) % 1440;
    onChange(Math.floor(total / 60), total % 60);
  };
  const label = formatTime(hour, minute, i18n.language);

  const Step = ({ mins, a11y, icon }: { mins: number; a11y: string; icon: 'minus' | 'plus' }) => (
    <PressableScale
      accessibilityLabel={a11y}
      onPress={() => shift(mins)}
      style={[styles.step, { backgroundColor: colors.primaryTint }]}
    >
      <Icon name={icon} color={colors.onPrimaryTint} size={16} strokeWidth={2.2} />
      <AppText variant="caption" weight="semibold" color="onPrimaryTint">
        {Math.abs(mins) === 60 ? t('time.stepHour') : t('time.stepMinutes')}
      </AppText>
    </PressableScale>
  );

  return (
    <View style={styles.wrap} accessibilityLabel={t('a11y.reminderTime', { time: label })}>
      <View style={styles.col}>
        <Step mins={-60} a11y={t('time.hourEarlier')} icon="minus" />
        <Step mins={-15} a11y={t('time.minutesEarlier')} icon="minus" />
      </View>
      <View style={[styles.display, { backgroundColor: colors.surfaceAlt }]} accessibilityLiveRegion="polite">
        <AppText variant="title" align="center">
          {label}
        </AppText>
      </View>
      <View style={styles.col}>
        <Step mins={60} a11y={t('time.hourLater')} icon="plus" />
        <Step mins={15} a11y={t('time.minutesLater')} icon="plus" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  col: { gap: spacing.xs },
  step: {
    minWidth: touchTarget + 28,
    minHeight: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: spacing.xs,
  },
  display: { flex: 1, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center' },
});
