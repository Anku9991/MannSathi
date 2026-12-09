import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Card } from './Card';

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.wrap}>
      <AppText variant="label" color="textMuted" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      <Card style={styles.card}>{children}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  title: { paddingHorizontal: spacing.xxs, textTransform: 'uppercase', letterSpacing: 0.6 },
  card: { gap: spacing.sm, paddingVertical: spacing.md },
});
