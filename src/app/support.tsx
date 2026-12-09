/**
 * Safety support screen. Shown immediately when a journal note mentions self-harm or suicide.
 * Helplines come first; the way forward is always open, never blocked.
 */
import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons/Icon';
import { Screen } from '@/components/Screen';
import { pick, safetyMessages } from '@/content/messages';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, touchTarget } from '@/theme/tokens';
import { HELPLINES, callNumber } from '@/utils/phone';

export default function Support() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const { next, redirect, assessmentId } = useLocalSearchParams<{
    next?: string;
    redirect?: 'consultation' | 'assessment-result';
    assessmentId?: string;
  }>();

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(pick(safetyMessages.title, lang));
  }, [lang]);

  const proceed = () => {
    if (redirect === 'consultation') {
      return router.replace({
        pathname: '/consultation',
        params: assessmentId ? { id: assessmentId } : undefined,
      });
    }
    if (redirect === 'assessment-result') {
      return router.replace({
        pathname: '/assessment-result',
        params: assessmentId ? { id: assessmentId } : undefined,
      });
    }
    return next
      ? router.replace({ pathname: '/result', params: { id: next } })
      : router.canGoBack()
        ? router.back()
        : router.replace('/home');
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={<Button variant="ghost" label={pick(safetyMessages.continue, lang)} onPress={proceed} />}
    >
      <Animated.View entering={FadeIn.duration(300)} style={styles.head}>
        <View style={[styles.heart, { backgroundColor: colors.careTint }]}>
          <Icon name="heart" color={colors.care} size={30} />
        </View>
        <AppText variant="title">{pick(safetyMessages.title, lang)}</AppText>
        <AppText>{pick(safetyMessages.body, lang)}</AppText>
      </Animated.View>

      <Card tone="careTint" style={styles.card}>
        <AppText variant="heading" color="onCareTint">
          {pick(safetyMessages.teleManasTitle, lang)}
        </AppText>
        <AppText variant="label" color="onCareTint" weight="regular">
          {pick(safetyMessages.teleManasBody, lang)}
        </AppText>
        <Button
          variant="care"
          icon="phone"
          label={t('support.callTeleManas')}
          onPress={() => void callNumber(HELPLINES.teleManas)}
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">{pick(safetyMessages.emergencyTitle, lang)}</AppText>
        <AppText variant="label" color="textMuted" weight="regular">
          {pick(safetyMessages.emergencyBody, lang)}
        </AppText>
        <Button
          variant="ghost"
          icon="phone"
          label={t('support.call112')}
          onPress={() => void callNumber(HELPLINES.emergency)}
        />
      </Card>

      <Card tone="primaryTint" style={styles.card}>
        <AppText variant="bodyStrong" color="onPrimaryTint">
          {pick(safetyMessages.groundingTitle, lang)}
        </AppText>
        <AppText color="onPrimaryTint">{pick(safetyMessages.groundingBody, lang)}</AppText>
        <AppText variant="label" color="onPrimaryTint" weight="regular">
          {pick(safetyMessages.trustedPerson, lang)}
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, paddingTop: spacing.md },
  heart: {
    width: touchTarget + 16,
    height: touchTarget + 16,
    borderRadius: (touchTarget + 16) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { gap: spacing.sm },
});
