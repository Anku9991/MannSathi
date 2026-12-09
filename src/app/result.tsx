import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { MoodFace } from '@/components/MoodFace';
import { Screen } from '@/components/Screen';
import { actionMessages, counsellorPrompt, pick, poorSleepNote, resultMessages } from '@/content/messages';
import { assessCheckIn, type ActionId } from '@/logic/mood';
import { useCheckins } from '@/store/checkins';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { HELPLINES, callNumber } from '@/utils/phone';

const ACTION_ICON: Record<ActionId, IconName> = {
  talk: 'talk',
  breathe: 'breathe',
  sleepSounds: 'moon',
  calmSounds: 'sounds',
  connect: 'heart',
  journal: 'note',
  movement: 'leaf',
  gratitude: 'sparkle',
  rest: 'moon',
};

const ACTION_ROUTE: Partial<Record<ActionId, Href>> = {
  talk: '/help',
  breathe: '/breathe',
  sleepSounds: '/sounds',
  calmSounds: '/sounds',
};

export default function Result() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const items = useCheckins((s) => s.items);
  const checkin = useMemo(() => items.find((c) => c.id === id) ?? items[items.length - 1], [items, id]);

  if (!checkin) return <Redirect href="/home" />;

  const a = assessCheckIn(checkin);
  const msg = resultMessages[a.tone];
  const otherActions = a.actions.filter((x) => !(a.suggestCounsellor && x === 'talk'));
  const sleepLabel = t(
    `checkin.sleep${checkin.sleep[0]!.toUpperCase()}${checkin.sleep.slice(1)}` as 'checkin.sleepPoor',
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={<Button variant="secondary" label={t('result.done')} onPress={() => router.replace('/home')} />}
    >
      <Animated.View entering={FadeInDown.duration(300)} style={styles.hero}>
        <MoodFace level={checkin.mood} size={88} />
        <AppText variant="caption" color="textMuted" align="center">
          {t('result.yourAnswers', {
            mood: t(`checkin.mood${checkin.mood}`),
            sleep: sleepLabel,
            stress: checkin.stress,
          })}
        </AppText>
        <AppText variant="title" align="center" accessibilityRole="header">
          {pick(msg.title, lang)}
        </AppText>
        <AppText color="textMuted" align="center">
          {pick(msg.body, lang)}
        </AppText>
        {a.poorSleep && a.tone !== 'tired' && (
          <AppText variant="label" color="textMuted" align="center">
            {pick(poorSleepNote, lang)}
          </AppText>
        )}
      </Animated.View>

      {a.suggestCounsellor && (
        <Animated.View entering={FadeInDown.delay(120).duration(300)}>
          <Card tone="careTint" style={styles.counsellor}>
            <View style={styles.row}>
              <View style={[styles.iconBubble, { backgroundColor: colors.care }]}>
                <Icon name="talk" color={colors.onCare} />
              </View>
              <AppText variant="heading" color="onCareTint" style={styles.flex}>
                {pick(counsellorPrompt.title, lang)}
              </AppText>
            </View>
            <AppText color="onCareTint">{pick(counsellorPrompt.body, lang)}</AppText>
            <Button variant="care" icon="talk" label={t('result.talk')} onPress={() => router.push('/help')} />
            <Button
              variant="ghost"
              icon="phone"
              label={t('result.callNow')}
              onPress={() => void callNumber(HELPLINES.teleManas)}
            />
          </Card>
        </Animated.View>
      )}

      <AppText variant="heading">{t('result.forYou')}</AppText>
      <View style={styles.actions}>
        {otherActions.map((action, i) => {
          const route = ACTION_ROUTE[action];
          return (
            <Animated.View key={action} entering={FadeInDown.delay(180 + i * 60).duration(300)}>
              <Card
                onPress={route ? () => router.push(route) : undefined}
                accessibilityRole={route ? 'button' : undefined}
                accessibilityLabel={`${pick(actionMessages[action].title, lang)}. ${pick(actionMessages[action].body, lang)}`}
                style={styles.actionCard}
              >
                <View style={[styles.iconBubble, { backgroundColor: colors.primaryTint }]}>
                  <Icon name={ACTION_ICON[action]} color={colors.onPrimaryTint} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{pick(actionMessages[action].title, lang)}</AppText>
                  <AppText variant="label" color="textMuted" weight="regular">
                    {pick(actionMessages[action].body, lang)}
                  </AppText>
                </View>
                {route && <Icon name="chevronRight" color={colors.textMuted} size={20} />}
              </Card>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.lg },
  counsellor: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBubble: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { gap: spacing.sm },
  actionCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
