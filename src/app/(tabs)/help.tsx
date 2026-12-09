import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { HELPLINES, callNumber } from '@/utils/phone';

export default function Help() {
  const { t } = useTranslation();
  return (
    <Screen>
      <View style={styles.head}>
        <AppText variant="title">{t('help.title')}</AppText>
        <AppText color="textMuted">{t('help.subtitle')}</AppText>
      </View>

      <Card tone="careTint" style={styles.card}>
        <Heading icon="phone" tone="care" title={t('help.teleManasTitle')} />
        <AppText color="onCareTint">{t('help.teleManasBody')}</AppText>
        <Button
          variant="care"
          icon="phone"
          label={t('help.teleManasCall')}
          onPress={() => void callNumber(HELPLINES.teleManas)}
        />
        <Button
          variant="ghost"
          label={t('help.teleManasAlt')}
          onPress={() => void callNumber(HELPLINES.teleManasTollFree)}
          size="md"
        />
      </Card>

      <Card style={styles.card}>
        <Heading icon="shield" tone="care" title={t('help.emergencyTitle')} />
        <AppText color="textMuted">{t('help.emergencyBody')}</AppText>
        <Button
          variant="careSoft"
          icon="phone"
          label={t('help.emergencyCall')}
          onPress={() => void callNumber(HELPLINES.emergency)}
        />
      </Card>

      <Card style={styles.card}>
        <Heading icon="hospital" tone="primary" title={t('help.counsellorTitle')} />
        <AppText color="textMuted">{t('help.counsellorBody')}</AppText>
        <Button
          variant="secondary"
          icon="calendar"
          label={t('help.counsellorBook')}
          onPress={() => router.push('/consultation')}
        />
      </Card>

      <AppText variant="caption" color="textMuted">
        {t('help.note')}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {t('common.disclaimer')}
      </AppText>
    </Screen>
  );
}

function Heading({ icon, title, tone }: { icon: IconName; title: string; tone: 'care' | 'primary' }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.bubble, { backgroundColor: tone === 'care' ? colors.care : colors.primaryTint }]}>
        <Icon name={icon} color={tone === 'care' ? colors.onCare : colors.onPrimaryTint} />
      </View>
      <AppText variant="heading" color={tone === 'care' ? 'onCareTint' : 'text'} style={styles.flex}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xxs },
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bubble: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});
