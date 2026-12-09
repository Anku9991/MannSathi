import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { MoodFace } from '@/components/MoodFace';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { checkedInToday, lowMoodHomeNudge, pick } from '@/content/messages';
import { BandCard } from '@/components/band/BandCard';
import { companionAvailable } from '@/companion/config';
import { shouldShowLowMoodAlert } from '@/logic/insights';
import { useAmbient } from '@/audio/ambient';
import { AMBIENT } from '@/audio/assets';
import { selectStreak, selectToday, useCheckins } from '@/store/checkins';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { dayKey, dayPart } from '@/utils/time';
import { useLargeText } from '@/utils/useLargeText';

export default function Home() {
  const { t } = useTranslation();
  const name = useSettings((s) => s.name);
  const part = dayPart(new Date().getHours());
  const large = useLargeText();
  const greeting = t(`home.greeting${part[0]!.toUpperCase()}${part.slice(1)}` as 'home.greetingMorning');

  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="title">{name ? t('home.greetingWithName', { greeting, name }) : greeting}</AppText>
        <AppText color="textMuted">{t('home.subtitle')}</AppText>
      </View>
      <NowPlaying />
      <Animated.View entering={FadeInDown.duration(300)}>
        <HospitalCheckCard />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(40).duration(300)}>
        <CheckInCard />
      </Animated.View>
      <LowMoodNudge />
      <Animated.View entering={FadeInDown.delay(80).duration(300)}>
        <StreakCard />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(120).duration(300)}>
        <BandCard />
      </Animated.View>
      {companionAvailable ? (
        <Animated.View entering={FadeInDown.delay(140).duration(300)}>
          <CompanionCard />
        </Animated.View>
      ) : null}
      <Animated.View entering={FadeInDown.delay(160).duration(300)} style={styles.quickWrap}>
        <AppText variant="heading">{t('home.quickTitle')}</AppText>
        <View style={[styles.quickRow, large && styles.quickStacked]}>
          <QuickAction icon="breathe" label={t('home.quickBreathe')} href="/breathe" />
          <QuickAction icon="sounds" label={t('home.quickSounds')} href="/sounds" />
          <QuickAction icon="talk" label={t('home.quickTalk')} href="/help" tone="care" />
        </View>
      </Animated.View>
    </Screen>
  );
}

function HospitalCheckCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const hospitalName = useSettings((s) => s.hospitalName);
  return (
    <Card tone="primaryTint" style={styles.todayCard}>
      <View style={styles.todayRow}>
        <View style={[styles.bubble, { backgroundColor: colors.primary }]}>
          <Icon name="hospital" color={colors.onPrimary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="caption" color="onPrimaryTint">
            {hospitalName}
          </AppText>
          <AppText variant="bodyStrong" color="onPrimaryTint">
            {t('home.kioskTitle')}
          </AppText>
        </View>
      </View>
      <AppText variant="label" color="onPrimaryTint" weight="regular">
        {t('home.kioskBody')}
      </AppText>
      <View style={styles.btnRow}>
        <Button
          size="md"
          style={styles.flex}
          label={t('home.kioskStart')}
          onPress={() => router.push('/assessment')}
        />
        <Button
          variant="ghost"
          size="md"
          style={styles.flex}
          label={t('home.kioskOpen')}
          onPress={() => router.push('/kiosk')}
        />
      </View>
    </Card>
  );
}

function CheckInCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const today = useCheckins(selectToday);

  if (today) {
    return (
      <Card style={styles.todayCard}>
        <View style={styles.todayRow}>
          <MoodFace level={today.mood} size={56} />
          <View style={styles.flex}>
            <AppText variant="label" color="textMuted">
              {t('home.todayTitle')}
            </AppText>
            <AppText variant="bodyStrong">{t(`checkin.mood${today.mood}`)}</AppText>
          </View>
        </View>
        <AppText color="textMuted">{pick(checkedInToday, lang)}</AppText>
        <View style={styles.btnRow}>
          <Button
            variant="secondary"
            size="md"
            style={styles.flex}
            label={t('home.viewResult')}
            onPress={() => router.push({ pathname: '/result', params: { id: today.id } })}
          />
          <Button
            variant="ghost"
            size="md"
            style={styles.flex}
            label={t('home.checkAgain')}
            onPress={() => router.push('/checkin')}
          />
        </View>
      </Card>
    );
  }

  return (
    <Card
      tone="primary"
      onPress={() => router.push('/checkin')}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.startTitle')}. ${t('home.startBody')}`}
      style={styles.startCard}
    >
      <View style={styles.faces}>
        {([1, 2, 3, 4, 5] as const).map((l) => (
          <View key={l} style={styles.faceBg}>
            <MoodFace level={l} size={44} />
          </View>
        ))}
      </View>
      <AppText variant="title" color="onPrimary">
        {t('home.startTitle')}
      </AppText>
      <AppText color="onPrimary" style={styles.soft}>
        {t('home.startBody')}
      </AppText>
      <View style={styles.cta}>
        <AppText variant="bodyStrong" color="onPrimary">
          {t('home.startCta')}
        </AppText>
        <Icon name="chevronRight" color={colors.onPrimary} size={20} />
      </View>
    </Card>
  );
}

/** Entry to the optional AI companion (only when this build has a companion server). */
function CompanionCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Card
      onPress={() => router.push('/companion')}
      accessibilityRole="button"
      accessibilityLabel={`${t('companion.homeTitle')}. ${t('companion.homeBody')}`}
      style={styles.companion}
    >
      <View style={[styles.companionIcon, { backgroundColor: colors.primaryTint }]}>
        <Icon name="chat" color={colors.onPrimaryTint} />
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{t('companion.homeTitle')}</AppText>
        <AppText variant="caption" color="textMuted">
          {t('companion.homeBody')}
        </AppText>
      </View>
      <Icon name="chevronRight" color={colors.textMuted} size={20} />
    </Card>
  );
}

/** Small bar that appears while calm sounds are selected, so they can be paused from Home. */
function NowPlaying() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const channels = useAmbient((s) => s.channels);
  const playing = useAmbient((s) => s.playing);
  const { play, pause } = useAmbient.getState();
  if (!channels.length || !playing) return null;
  const names = channels.map((c) => t(`sounds.names.${c.id}`)).join(' + ');
  return (
    <Animated.View entering={FadeInDown.duration(250)}>
      <Card
        tone="primaryTint"
        onPress={() => router.push('/sounds')}
        accessibilityLabel={`${t('sounds.playing')}: ${names}`}
        style={styles.nowPlaying}
      >
        <Icon name={AMBIENT[channels[0]!.id].icon} color={colors.onPrimaryTint} />
        <View style={styles.flex}>
          <AppText variant="caption" color="onPrimaryTint">
            {t('sounds.playing')}
          </AppText>
          <AppText variant="bodyStrong" color="onPrimaryTint" numberOfLines={1}>
            {names}
          </AppText>
        </View>
        <PressableScale
          accessibilityLabel={playing ? t('sounds.pause') : t('sounds.play')}
          onPress={() => void (playing ? pause() : play())}
          style={[styles.playBtn, { backgroundColor: colors.primary }]}
        >
          <Icon name={playing ? 'pause' : 'play'} color={colors.onPrimary} size={18} />
        </PressableScale>
      </Card>
    </Animated.View>
  );
}

/** Gentle nudge while mood has been low for 3+ days in a row (full alert lives in Insights). */
function LowMoodNudge() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const show = useCheckins((s) => shouldShowLowMoodAlert(s.items, dayKey(Date.now())));
  if (!show) return null;
  return (
    <Animated.View entering={FadeInDown.duration(300)}>
      <Card tone="careTint" style={styles.nudge}>
        <View style={styles.todayRow}>
          <Icon name="heart" color={colors.care} />
          <AppText variant="bodyStrong" color="onCareTint" style={styles.flex}>
            {pick(lowMoodHomeNudge.title, lang)}
          </AppText>
        </View>
        <AppText color="onCareTint">{pick(lowMoodHomeNudge.body, lang)}</AppText>
        <View style={styles.btnRow}>
          <Button
            variant="care"
            size="md"
            style={styles.flex}
            label={t('home.lowMoodTalk')}
            onPress={() => router.push('/help')}
          />
          <Button
            variant="ghost"
            size="md"
            style={styles.flex}
            label={t('home.lowMoodInsights')}
            onPress={() => router.push('/insights')}
          />
        </View>
      </Card>
    </Animated.View>
  );
}

function StreakCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const streak = useCheckins(selectStreak);
  return (
    <Card style={styles.streak}>
      <View style={[styles.bubble, { backgroundColor: colors.careTint }]}>
        <Icon name="streak" color={colors.care} />
      </View>
      <View style={styles.flex}>
        <AppText variant="label" color="textMuted">
          {t('home.streakTitle')}
        </AppText>
        <AppText variant="heading">{t('home.streakDays', { count: streak })}</AppText>
        <AppText variant="caption" color="textMuted">
          {streak === 0 ? t('home.streakZero') : t('home.streakHint')}
        </AppText>
      </View>
    </Card>
  );
}

function QuickAction({
  icon,
  label,
  href,
  tone = 'primary',
}: {
  icon: IconName;
  label: string;
  href: Href;
  tone?: 'primary' | 'care';
}) {
  const { colors, shadow } = useTheme();
  return (
    <PressableScale
      accessibilityLabel={label}
      onPress={() => router.push(href)}
      style={[styles.quick, { backgroundColor: colors.surface }, shadow.soft]}
    >
      <View style={[styles.bubble, { backgroundColor: tone === 'care' ? colors.careTint : colors.primaryTint }]}>
        <Icon name={icon} color={tone === 'care' ? colors.care : colors.onPrimaryTint} />
      </View>
      <AppText variant="label" weight="semibold" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: spacing.xxs },
  companion: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  companionIcon: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startCard: { gap: spacing.xs, padding: spacing.xl },
  faces: { flexDirection: 'row', gap: 6, marginBottom: spacing.sm },
  faceBg: { borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.14)', padding: 2 },
  soft: { opacity: 0.9 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, marginTop: spacing.sm },
  todayCard: { gap: spacing.md },
  nudge: { gap: spacing.sm },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  btnRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  streak: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  bubble: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickWrap: { gap: spacing.sm },
  nowPlaying: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  playBtn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quickStacked: { flexDirection: 'column' },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.card,
    minHeight: 104,
  },
});
