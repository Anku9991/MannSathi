import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { AppText } from './AppText';

/** Always shown next to values that come from the demo band, so sample data is never mistaken for real data. */
export function DemoBadge() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.careTint }]}>
      <AppText variant="caption" weight="semibold" color="onCareTint">
        {t('common.demoData')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
});
