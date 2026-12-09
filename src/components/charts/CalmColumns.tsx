/** Calm minutes per day: thin columns with 4px rounded tops on a baseline; the best day is labelled. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { decorative } from '@/utils/a11y';
import { useChartWidth } from './useChartWidth';
import { XAxis } from './XAxis';

const H = 96;
const TOP = 20;

/** Bar with rounded top corners only (data end), square at the baseline. */
const bar = (x: number, w: number, top: number, base: number) => {
  const r = Math.min(4, w / 2, base - top);
  return `M${x},${base} L${x},${top + r} Q${x},${top} ${x + r},${top} L${x + w - r},${top} Q${x + w},${top} ${x + w},${top + r} L${x + w},${base} Z`;
};

export function CalmColumns({
  data,
  labelFor,
}: {
  data: { day: string; minutes: number }[];
  labelFor: (i: number) => string | null;
}) {
  const { colors } = useTheme();
  const { width, onLayout } = useChartWidth();
  const max = Math.max(1, ...data.map((d) => d.minutes));
  const step = width / data.length;
  const w = Math.min(24, Math.max(3, step - 4));
  const base = H - 1;
  const best = data.reduce((bi, d, i) => (d.minutes > (data[bi]?.minutes ?? 0) ? i : bi), 0);

  return (
    <View onLayout={onLayout}>
      <View style={{ height: H }}>
        <Svg width={width} height={H} {...decorative}>
          {data.map((d, i) =>
            d.minutes > 0 ? (
              <Path
                key={d.day}
                d={bar(step * i + (step - w) / 2, w, TOP + (1 - d.minutes / max) * (base - TOP), base)}
                fill={colors.chartSeries}
              />
            ) : null,
          )}
          <Line x1={0} x2={width} y1={base + 0.5} y2={base + 0.5} stroke={colors.border} strokeWidth={1} />
        </Svg>
        {data[best] && data[best].minutes > 0 ? (
          <AppText
            variant="caption"
            weight="semibold"
            style={[
              styles.peak,
              {
                left: Math.min(width - 48, Math.max(0, step * best + step / 2 - 24)),
                top: TOP + (1 - data[best].minutes / max) * (base - TOP) - 18,
              },
            ]}
            {...decorative}
          >
            {data[best].minutes}m
          </AppText>
        ) : null}
      </View>
      <XAxis count={data.length} offset={0} width={width} labelFor={labelFor} />
    </View>
  );
}

const styles = StyleSheet.create({
  peak: { position: 'absolute', width: 48, textAlign: 'center', fontSize: 11 },
});
