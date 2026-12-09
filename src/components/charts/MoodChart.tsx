/**
 * Mood over time: one line (no legend needed), gaps on days without a check-in, dots on each
 * check-in with a surface-coloured ring, mood faces as the y-axis. Tap a day to see details
 * (the parent shows them as text below); a list view is always available as an alternative.
 */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { MoodFace } from '@/components/MoodFace';
import type { DayPoint } from '@/logic/insights';
import { useTheme } from '@/theme/ThemeProvider';
import { decorative } from '@/utils/a11y';
import { useChartWidth } from './useChartWidth';
import { XAxis } from './XAxis';

const H = 168;
const AXIS_W = 30;
const PAD_T = 12;
const PAD_B = 12;

interface Props {
  series: DayPoint[];
  selected: string | null;
  onSelect: (day: string | null) => void;
  /** x-axis labels for these indexes */
  labelFor: (p: DayPoint, i: number) => string | null;
  dayLabel: (p: DayPoint) => string;
}

export function MoodChart({ series, selected, onSelect, labelFor, dayLabel }: Props) {
  const { colors } = useTheme();
  const { width, onLayout } = useChartWidth();
  const plotW = Math.max(40, width - AXIS_W);
  const step = plotW / series.length;
  const x = (i: number) => AXIS_W + step * (i + 0.5);
  const y = (mood: number) => PAD_T + ((5 - mood) / 4) * (H - PAD_T - PAD_B);
  const dense = series.length > 10;
  const r = dense ? 3.5 : 5;

  // Line segments only between consecutive days that both have a check-in.
  let d = '';
  series.forEach((p, i) => {
    if (p.mood === null) return;
    const prev = series[i - 1];
    d += `${prev && prev.mood !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.mood).toFixed(1)} `;
  });
  const selIndex = series.findIndex((p) => p.day === selected);

  return (
    <View onLayout={onLayout}>
      <View style={{ height: H }}>
        <Svg width={width} height={H} {...decorative}>
          {[1, 2, 3, 4, 5].map((m) => (
            <Line key={m} x1={AXIS_W} x2={width} y1={y(m)} y2={y(m)} stroke={colors.chartGrid} strokeWidth={1} />
          ))}
          {selIndex >= 0 && (
            <Line
              x1={x(selIndex)}
              x2={x(selIndex)}
              y1={PAD_T - 6}
              y2={H - PAD_B + 6}
              stroke={colors.textMuted}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}
          <Path
            d={d}
            stroke={colors.chartSeries}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {series.map((p, i) =>
            p.mood === null ? null : (
              <Circle
                key={p.day}
                cx={x(i)}
                cy={y(p.mood)}
                r={i === selIndex ? r + 1.5 : r}
                fill={colors.chartSeries}
                stroke={colors.surface}
                strokeWidth={2}
              />
            ),
          )}
        </Svg>
        {/* y-axis: mood faces instead of numbers */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none" {...decorative}>
          {([5, 3, 1] as const).map((m) => (
            <View key={m} style={[styles.face, { top: y(m) - 10 }]}>
              <MoodFace level={m} size={20} />
            </View>
          ))}
        </View>
        {/* tap targets: one column per day, full height (larger than the dots) */}
        <View style={[styles.hitRow, { left: AXIS_W }]}>
          {series.map((p) => (
            <Pressable
              key={p.day}
              style={styles.hit}
              onPress={() => onSelect(p.day === selected ? null : p.day)}
              accessible={false}
              importantForAccessibility="no"
              accessibilityLabel={dayLabel(p)}
            />
          ))}
        </View>
      </View>
      <XAxis count={series.length} offset={AXIS_W} width={width} labelFor={(i) => labelFor(series[i]!, i)} />
    </View>
  );
}

const styles = StyleSheet.create({
  face: { position: 'absolute', left: 0, width: 20, height: 20 },
  hitRow: { position: 'absolute', top: 0, right: 0, bottom: 0, flexDirection: 'row' },
  hit: { flex: 1 },
});
