import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { Illustration } from '@/components/Illustration';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { useSettings, type Language } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';

/**
 * Hospital Reception / Main Entrance Kiosk Welcome Screen.
 * Designed for a tablet placed at the hospital entrance or Psychiatry OPD reception.
 */
export default function KioskWelcome() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const hospitalName = useSettings((s) => s.hospitalName);
  const psychiatryDepartment = useSettings((s) => s.psychiatryDepartment);
  const language = useSettings((s) => s.language);
  const update = useSettings((s) => s.update);

  const toggleLanguage = () => {
    const next: Language = language === 'en' ? 'hi' : 'en';
    update({ language: next });
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <>
          <Button
            label={t('kiosk.startCta')}
            icon="sparkle"
            onPress={() => router.push('/assessment')}
          />
          <Button
            variant="secondary"
            label={t('kiosk.directConsult')}
            icon="hospital"
            onPress={() => router.push('/consultation')}
          />
          <View style={styles.footerLinks}>
            <PressableScale
              accessibilityRole="button"
              onPress={() => router.push('/home')}
              style={styles.linkBtn}
            >
              <AppText variant="label" color="primary">
                {t('kiosk.openCompanion')}
              </AppText>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              onPress={() => router.push('/settings')}
              style={styles.linkBtn}
            >
              <AppText variant="label" color="textMuted">
                {t('kiosk.staffSettings')}
              </AppText>
            </PressableScale>
          </View>
        </>
      }
    >
      <View style={styles.topBar}>
        <View style={styles.hospitalBrand}>
          <View style={[styles.hospitalIcon, { backgroundColor: colors.primaryTint }]}>
            <Icon name="hospital" color={colors.onPrimaryTint} size={20} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {hospitalName}
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {psychiatryDepartment}
            </AppText>
          </View>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('settings.language')}
          onPress={toggleLanguage}
          style={[styles.langPill, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
        >
          <Icon name="globe" color={colors.primary} size={16} />
          <AppText variant="label" color="primary">
            {language === 'en' ? 'हिन्दी' : 'English'}
          </AppText>
        </PressableScale>
      </View>

      <Animated.View entering={FadeInDown.duration(300)}>
        <Card tone="primary" style={styles.heroCard}>
          <View style={[styles.badge, { backgroundColor: colors.surface }]}>
            <AppText variant="caption" color="primary">
              {t('kiosk.badge')}
            </AppText>
          </View>
          <View style={styles.heroArt}>
            <Illustration kind="welcome" />
          </View>
          <AppText variant="display" color="onPrimary" align="center" accessibilityRole="header">
            {t('kiosk.title')}
          </AppText>
          <AppText color="onPrimary" align="center" style={styles.heroSub}>
            {t('kiosk.subtitle')}
          </AppText>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).duration(300)} style={styles.steps}>
        <StepRow icon="user" title={t('kiosk.step1Title')} body={t('kiosk.step1Body')} />
        <StepRow icon="note" title={t('kiosk.step2Title')} body={t('kiosk.step2Body')} />
        <StepRow icon="hospital" title={t('kiosk.step3Title')} body={t('kiosk.step3Body')} tone="care" />
      </Animated.View>

      <AppText variant="caption" color="textMuted" align="center">
        {t('kiosk.disclaimer')}
      </AppText>
    </Screen>
  );
}

function StepRow({
  icon,
  title,
  body,
  tone = 'primary',
}: {
  icon: IconName;
  title: string;
  body: string;
  tone?: 'primary' | 'care';
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.stepCard}>
      <View
        style={[
          styles.stepBubble,
          { backgroundColor: tone === 'care' ? colors.careTint : colors.primaryTint },
        ]}
      >
        <Icon name={icon} color={tone === 'care' ? colors.onCareTint : colors.onPrimaryTint} size={22} />
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="label" color="textMuted" weight="regular">
          {body}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  hospitalBrand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  hospitalIcon: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  heroCard: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.pill,
  },
  heroArt: { height: 110, alignItems: 'center', justifyContent: 'center' },
  heroSub: { opacity: 0.94 },
  steps: { gap: spacing.sm },
  stepCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBubble: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLinks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xxs,
  },
  linkBtn: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
});
