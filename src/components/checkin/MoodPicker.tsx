import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { MoodFace, type MoodLevel } from '@/components/MoodFace';
import { PressableScale } from '@/components/PressableScale';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';

const LEVELS: MoodLevel[] = [1, 2, 3, 4, 5];

export function MoodPicker({ value, onChange }: { value: MoodLevel | null; onChange: (m: MoodLevel) => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('checkin.moodQ')} style={styles.row}>
      {LEVELS.map((l) => {
        const selected = value === l;
        return (
          <PressableScale
            key={l}
            accessibilityRole="radio"
            accessibilityLabel={t(`checkin.mood${l}`)}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => onChange(l)}
            pressedScale={0.92}
            style={[styles.item, selected && { backgroundColor: colors.primaryTint }]}
          >
            <MoodFace level={l} size={54} selected={selected} dimmed={value !== null && !selected} />
            <AppText
              variant="caption"
              weight={selected ? 'semibold' : 'medium'}
              color={selected ? 'onPrimaryTint' : 'textMuted'}
              align="center"
              numberOfLines={2}
            >
              {t(`checkin.mood${l}`)}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xxs },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    minHeight: touchTarget,
  },
});
