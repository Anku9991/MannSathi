import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { decorative } from '@/utils/a11y';

const LABEL_W = 60;

/** Day labels centred under each column; only the indexes that return a label are drawn. */
export function XAxis({
  count,
  offset,
  width,
  labelFor,
}: {
  count: number;
  offset: number;
  width: number;
  labelFor: (i: number) => string | null;
}) {
  const step = (width - offset) / count;
  return (
    <View style={styles.row} {...decorative}>
      {Array.from({ length: count }, (_, i) => {
        const label = labelFor(i);
        if (!label) return null;
        const center = offset + step * (i + 0.5);
        const left = Math.min(width - LABEL_W, Math.max(0, center - LABEL_W / 2));
        const align = left === 0 && center < LABEL_W / 2 ? 'left' : left === width - LABEL_W ? 'right' : 'center';
        return (
          <AppText
            key={i}
            variant="caption"
            color="textMuted"
            numberOfLines={1}
            style={[styles.label, { left, textAlign: align }]}
          >
            {label}
          </AppText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 20, marginTop: 4 },
  label: { position: 'absolute', width: LABEL_W, fontSize: 11 },
});
