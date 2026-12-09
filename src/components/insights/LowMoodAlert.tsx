import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons/Icon';
import { interpolate, lowMoodStreakMessage, pick } from '@/content/messages';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { HELPLINES, callNumber } from '@/utils/phone';

/** Shown when mood has been low (1–2) for 3+ days in a row. Supportive, never alarming. */
export function LowMoodAlert({ days }: { days: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  return (
    <Card tone="careTint" style={styles.card} accessibilityRole="alert">
      <View style={styles.row}>
        <Icon name="heart" color={colors.care} />
        <AppText variant="heading" color="onCareTint" style={styles.flex} accessibilityRole="header">
          {pick(lowMoodStreakMessage.title, lang)}
        </AppText>
      </View>
      <AppText color="onCareTint">{interpolate(pick(lowMoodStreakMessage.body, lang), { days })}</AppText>
      <Button variant="care" icon="talk" label={t('insights.alertTalk')} onPress={() => router.push('/help')} />
      <Button
        variant="ghost"
        icon="phone"
        size="md"
        label={t('insights.alertCall')}
        onPress={() => void callNumber(HELPLINES.teleManas)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  flex: { flex: 1 },
});
