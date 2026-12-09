/**
 * "Delete all my data" confirmation. Lists exactly what goes, offers an export first, needs
 * an explicit "I understand" before the button works, then reports what really happened
 * (the wipe is verified on disk — see storage/wipe.ts).
 */
import React, { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { exportAndShare } from '@/storage/exportFile';
import { deleteAllMyData } from '@/storage/wipe';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';

const ITEMS: { key: string; icon: IconName }[] = [
  { key: 'checkins', icon: 'note' },
  { key: 'voice', icon: 'mic' },
  { key: 'calm', icon: 'leaf' },
  { key: 'reminders', icon: 'bell' },
  { key: 'settings', icon: 'settings' },
  { key: 'key', icon: 'lock' },
];

type Phase = 'confirm' | 'deleting' | 'done' | 'failed';

export default function DeleteData() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [understood, setUnderstood] = useState(false);
  const [phase, setPhase] = useState<Phase>('confirm');

  const run = async () => {
    setPhase('deleting');
    const result = await deleteAllMyData().catch(() => ({ ok: false, problems: [] }));
    // Haptics setting was just reset to its default (on), which is fine for this one confirmation.
    if (result.ok) {
      feedback.success();
      setPhase('done');
      AccessibilityInfo.announceForAccessibility(t('deleteData.doneTitle'));
    } else {
      setPhase('failed');
      AccessibilityInfo.announceForAccessibility(t('deleteData.failed'));
    }
  };

  if (phase === 'done') {
    return (
      <Screen>
        <Animated.View entering={FadeIn.duration(300)} style={styles.doneWrap}>
          <View style={[styles.doneIcon, { backgroundColor: colors.primaryTint }]}>
            <Icon name="check" size={36} color={colors.onPrimaryTint} />
          </View>
          <AppText variant="title" align="center" accessibilityRole="header">
            {t('deleteData.doneTitle')}
          </AppText>
          <AppText color="textMuted" align="center">
            {t('deleteData.doneBody')}
          </AppText>
          <Button
            label={t('deleteData.startAgain')}
            onPress={() => router.replace('/onboarding')}
            style={styles.stretch}
          />
        </Animated.View>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View style={styles.footer}>
          {phase === 'failed' && (
            <AppText variant="label" color="care" accessibilityRole="alert">
              {t('deleteData.failed')}
            </AppText>
          )}
          <Button
            variant="care"
            icon="trash"
            label={phase === 'failed' ? t('deleteData.retry') : t('deleteData.delete')}
            disabled={!understood || phase === 'deleting'}
            loading={phase === 'deleting'}
            onPress={() => void run()}
          />
        </View>
      }
    >
      <ScreenHeader />
      <AppText variant="title" accessibilityRole="header">
        {t('deleteData.title')}
      </AppText>
      <AppText color="textMuted">{t('deleteData.body')}</AppText>

      <Card style={styles.card}>
        {ITEMS.map((i) => (
          <View key={i.key} style={styles.item}>
            <Icon name={i.icon} size={20} color={colors.care} />
            <AppText style={styles.flex}>{t(`deleteData.items.${i.key}`)}</AppText>
          </View>
        ))}
      </Card>

      <Card tone="careTint" elevated={false} style={styles.card}>
        <AppText variant="bodyStrong" color="onCareTint">
          {t('deleteData.irreversible')}
        </AppText>
      </Card>

      <Card tone="surfaceAlt" elevated={false} style={styles.card}>
        <AppText variant="label" color="textMuted">
          {t('deleteData.exportFirst')}
        </AppText>
        <Button
          variant="secondary"
          size="md"
          icon="export"
          label={t('settings.export')}
          onPress={() => void exportAndShare(t('settings.exportDialog'))}
        />
      </Card>

      <PressableScale
        accessibilityRole="checkbox"
        accessibilityState={{ checked: understood }}
        accessibilityLabel={t('deleteData.confirm')}
        onPress={() => {
          feedback.tap();
          setUnderstood((v) => !v);
        }}
        pressedScale={0.99}
        style={styles.check}
      >
        <View
          style={[
            styles.box,
            { borderColor: understood ? colors.care : colors.textMuted },
            understood && { backgroundColor: colors.care },
          ]}
        >
          {understood && <Icon name="check" size={16} color={colors.onCare} />}
        </View>
        <AppText style={styles.flex}>{t('deleteData.confirm')}</AppText>
      </PressableScale>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
  card: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', minHeight: 32 },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingVertical: spacing.xs,
  },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  footer: { gap: spacing.sm },
  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingTop: spacing.xxxl },
  doneIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
