import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { PressableScale } from '@/components/PressableScale';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import type { StressLevel } from '@/logic/mood';

const LEVELS: StressLevel[] = [1, 2, 3, 4, 5];

/** 1–5 stress scale drawn as gently rising bars. High values turn coral (care), never red. */
export function StressScale({ value, onChange }: { value: StressLevel | null; onChange: (s: StressLevel) => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const high = value !== null && value >= 4;
  return (
    <View style={styles.wrap}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('checkin.stressQ')} style={styles.row}>
        {LEVELS.map((l) => {
          const selected = value === l;
          const filled = value !== null && l <= value;
          const fill = filled ? (high ? colors.care : colors.primary) : colors.surfaceAlt;
          const extra = l === 1 ? `, ${t('checkin.stressLow')}` : l === 5 ? `, ${t('checkin.stressHigh')}` : '';
          return (
            <PressableScale
              key={l}
              accessibilityRole="radio"
              accessibilityLabel={t('checkin.stressValue', { value: l }) + extra}
              accessibilityState={{ selected, checked: selected }}
              onPress={() => onChange(l)}
              pressedScale={0.94}
              style={[
                styles.bar,
                {
                  height: 56 + l * 12,
                  backgroundColor: fill,
                  borderWidth: selected ? 2.5 : 0,
                  borderColor: colors.text,
                },
              ]}
            >
              <AppText variant="heading" color={filled ? (high ? 'onCare' : 'onPrimary') : 'text'}>
                {l}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
      <View style={styles.legend}>
        <AppText variant="caption" color="textMuted">
          {t('checkin.stressLow')}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {t('checkin.stressHigh')}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs },
  bar: {
    flex: 1,
    minWidth: touchTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.sm,
  },
  legend: { flexDirection: 'row', justifyContent: 'space-between' },
});
