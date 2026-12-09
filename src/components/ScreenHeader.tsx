import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, touchTarget } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon } from './icons/Icon';
import { PressableScale } from './PressableScale';

/** Title row with a round back button, for screens pushed on top of the tabs. */
export function ScreenHeader({ title, onBack }: { title?: string; onBack?: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')));
  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityLabel={t('common.back')}
        onPress={back}
        style={[styles.btn, { backgroundColor: colors.surfaceAlt }]}
      >
        <Icon name="chevronLeft" color={colors.text} size={22} />
      </PressableScale>
      {title ? (
        <AppText variant="heading" style={styles.title} numberOfLines={2}>
          {title}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1 },
});
