/**
 * Sleep answers as one stacked bar (poor → okay → good, sequential ramp), with 2px gaps
 * between segments and a legend that names each part and its count — colour is never
 * the only way to read it.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import type { Sleep } from '@/logic/mood';
import { useTheme } from '@/theme/ThemeProvider';
import { decorative } from '@/utils/a11y';

const ORDER: Sleep[] = ['poor', 'okay', 'good'];

export function SleepBar({
  counts,
  labels,
  nights,
}: {
  counts: Record<Sleep, number>;
  labels: Record<Sleep, string>;
  nights: (n: number) => string;
}) {
  const { colors } = useTheme();
  const total = ORDER.reduce((s, k) => s + counts[k], 0);
  const present = ORDER.filter((k) => counts[k] > 0);
  return (
    <View style={styles.wrap}>
      <View style={styles.bar} {...decorative}>
        {present.map((k, i) => (
          <View
            key={k}
            style={{
              flex: counts[k],
              backgroundColor: colors.sleepRamp[ORDER.indexOf(k)],
              borderTopLeftRadius: i === 0 ? 8 : 0,
              borderBottomLeftRadius: i === 0 ? 8 : 0,
              borderTopRightRadius: i === present.length - 1 ? 8 : 0,
              borderBottomRightRadius: i === present.length - 1 ? 8 : 0,
              marginLeft: i === 0 ? 0 : 2,
            }}
          />
        ))}
      </View>
      <View style={styles.legend}>
        {ORDER.map((k, i) => (
          <View
            key={k}
            style={styles.item}
            accessible
            accessibilityLabel={`${labels[k]}: ${nights(counts[k])}${total ? `, ${Math.round((counts[k] / total) * 100)}%` : ''}`}
          >
            <View style={[styles.swatch, { backgroundColor: colors.sleepRamp[i] }]} />
            <AppText variant="label">{labels[k]}</AppText>
            <AppText variant="label" color="textMuted">
              {counts[k]}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  bar: { flexDirection: 'row', height: 16 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 24 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
});
