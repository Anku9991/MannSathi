import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { decorative } from '@/utils/a11y';
import { AppText } from './AppText';

interface Props {
  score: number;
  size?: number;
  tone?: 'primary' | 'care';
  label?: string;
}

/** Circular 0–100 mental wellbeing score ring for kiosk screening results. */
export function ScoreRing({ score, size = 148, tone, label = '/ 100' }: Props) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const resolvedTone = tone ?? (clamped < 70 ? 'care' : 'primary');
  const strokeColor = resolvedTone === 'care' ? colors.care : colors.primary;
  const trackColor = resolvedTone === 'care' ? colors.careTint : colors.primaryTint;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <View
      style={[styles.wrap, { width: size, height: size }]}
      accessible
      accessibilityLabel={`${clamped} ${label}`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} {...decorative}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          fill="none"
        />
      </Svg>
      <View style={styles.center}>
        <AppText variant="display" color={resolvedTone}>
          {clamped}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {label}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
