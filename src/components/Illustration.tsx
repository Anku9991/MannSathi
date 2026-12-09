/** Soft, abstract onboarding illustrations drawn in SVG with theme colours. */
import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { MoodFace } from './MoodFace';
import { View, StyleSheet } from 'react-native';
import { decorative } from '@/utils/a11y';

export function Illustration({ kind, size = 220 }: { kind: 'welcome' | 'privacy' | 'personal'; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, { width: size, height: size }]} {...decorative}>
      <Svg width={size} height={size} viewBox="0 0 220 220" style={StyleSheet.absoluteFill}>
        <Circle cx="110" cy="110" r="104" fill={colors.primaryTint} />
        <Circle cx="110" cy="110" r="78" fill={colors.surface} opacity={0.65} />
        <Circle cx="176" cy="46" r="14" fill={colors.careTint} />
        <Circle cx="40" cy="172" r="9" fill={colors.careTint} />
        {kind === 'welcome' && (
          <G>
            <Path
              d="M40 132c22-14 40-14 70 0s48 14 70 0"
              stroke={colors.primary}
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
              opacity={0.35}
            />
            <Path
              d="M50 152c20-10 36-10 60 0s40 10 60 0"
              stroke={colors.primary}
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
              opacity={0.2}
            />
          </G>
        )}
        {kind === 'privacy' && (
          <G>
            <Path d="M110 52 70 66v32c0 25 17 44 40 52 23-8 40-27 40-52V66Z" fill={colors.primary} />
            <Rect x="94" y="94" width="32" height="26" rx="6" fill={colors.surface} />
            <Path
              d="M100 94v-7a10 10 0 0 1 20 0v7"
              stroke={colors.surface}
              strokeWidth={5}
              fill="none"
              strokeLinecap="round"
            />
            <Circle cx="110" cy="106" r="3.5" fill={colors.primary} />
          </G>
        )}
        {kind === 'personal' && (
          <G>
            <Circle cx="110" cy="104" r="36" fill={colors.primary} />
            <Path
              d="M110 80v6M110 122v6M86 104h-6M140 104h-6M93 87l-4-4M131 125l-4-4M93 121l-4 4M131 83l-4 4"
              stroke={colors.surface}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <Circle cx="110" cy="104" r="12" fill={colors.surface} />
            <Path
              d="M62 160c16-8 32-8 48 0s32 8 48 0"
              stroke={colors.primary}
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
              opacity={0.3}
            />
          </G>
        )}
      </Svg>
      {kind === 'welcome' && (
        <View style={styles.faces}>
          <MoodFace level={2} size={46} dimmed />
          <MoodFace level={4} size={72} />
          <MoodFace level={3} size={46} dimmed />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  faces: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -24 },
});
