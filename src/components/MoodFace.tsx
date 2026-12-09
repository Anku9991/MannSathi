/**
 * Hand-drawn SVG mood faces, level 1 (very low) … 5 (great).
 * Soft, friendly shapes: no harsh frowns or tears, so a low choice never feels judged.
 */
import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { decorative } from '@/utils/a11y';

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

interface Props {
  level: MoodLevel;
  size?: number;
  /** Draws a ring in the primary colour when selected */
  selected?: boolean;
  dimmed?: boolean;
}

export function MoodFace({ level, size = 56, selected = false, dimmed = false }: Props) {
  const { colors } = useTheme();
  const fill = colors.mood[level - 1]!;
  const ink = colors.text;
  const stroke = { stroke: ink, strokeWidth: 2.2, strokeLinecap: 'round' as const, fill: 'none' };

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" opacity={dimmed ? 0.55 : 1} {...decorative}>
      {selected && <Circle cx="32" cy="32" r="30.5" stroke={colors.primary} strokeWidth={3} fill="none" />}
      <Circle cx="32" cy="32" r={selected ? 26.5 : 28} fill={fill} />
      {eyes(level, stroke, ink)}
      {mouth(level, stroke)}
      {level >= 4 && (
        <>
          <Circle cx="19" cy="36" r="3.2" fill={colors.care} opacity={0.18} />
          <Circle cx="45" cy="36" r="3.2" fill={colors.care} opacity={0.18} />
        </>
      )}
    </Svg>
  );
}

type Stroke = { stroke: string; strokeWidth: number; strokeLinecap: 'round'; fill: string };

function eyes(level: MoodLevel, s: Stroke, ink: string) {
  switch (level) {
    case 1:
      // tired, heavy eyelids with soft brows
      return (
        <>
          <Path {...s} d="M20 28c2 1.6 5 1.6 7 0" />
          <Path {...s} d="M37 28c2 1.6 5 1.6 7 0" />
          <Path {...s} d="M19 21.5l6.5-2.2M45 21.5l-6.5-2.2" />
        </>
      );
    case 2:
      return (
        <>
          <Circle cx="23.5" cy="27.5" r="2.4" fill={ink} />
          <Circle cx="40.5" cy="27.5" r="2.4" fill={ink} />
          <Path {...s} d="M19.5 21.5l6-1.2M44.5 21.5l-6-1.2" />
        </>
      );
    case 3:
      return (
        <>
          <Circle cx="23.5" cy="27.5" r="2.4" fill={ink} />
          <Circle cx="40.5" cy="27.5" r="2.4" fill={ink} />
        </>
      );
    case 4:
      return (
        <>
          <Circle cx="23.5" cy="27" r="2.5" fill={ink} />
          <Circle cx="40.5" cy="27" r="2.5" fill={ink} />
        </>
      );
    case 5:
      // happy, closed crescent eyes
      return (
        <>
          <Path {...s} d="M19.5 28.5c1.5-3 6.5-3 8 0" />
          <Path {...s} d="M36.5 28.5c1.5-3 6.5-3 8 0" />
        </>
      );
  }
}

function mouth(level: MoodLevel, s: Stroke) {
  switch (level) {
    case 1:
      return <Path {...s} d="M24 43.5c4-3.2 12-3.2 16 0" />;
    case 2:
      return <Path {...s} d="M25 42.5c3.5-1.6 10.5-1.6 14 0" />;
    case 3:
      return <Path {...s} d="M25 41h14" />;
    case 4:
      return <Path {...s} d="M24 39.5c4 3.6 12 3.6 16 0" />;
    case 5:
      return <Path {...s} d="M22 38.5c4.5 6 15.5 6 20 0Z" fill={s.stroke} fillOpacity={0.9} />;
  }
}
