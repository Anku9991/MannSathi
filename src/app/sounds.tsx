import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Slider from '@react-native-community/slider';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Segmented } from '@/components/Segmented';
import { TIMER_OPTIONS, useAmbient } from '@/audio/ambient';
import { AMBIENT, SOUND_IDS, type SoundId } from '@/audio/assets';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius, spacing, touchTarget } from '@/theme/tokens';

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};

export default function Sounds() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const soundEnabled = useSettings((s) => s.soundEnabled);
  const { channels, playing, timerEndsAt, timerMinutes, toggleSound, setVolume, play, pause, stop, setTimer } =
    useAmbient();
  const [notice, setNotice] = useState<string | null>(null);
  const [, forceTick] = useState(0);

  // Refresh the sleep-timer countdown once a second while it runs.
  useEffect(() => {
    if (!timerEndsAt) return;
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [timerEndsAt]);

  const onTile = (id: SoundId) => {
    const r = toggleSound(id);
    setNotice(r === 'full' ? t('sounds.full') : null);
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <View style={styles.row}>
          {channels.length > 0 && (
            <Button
              variant="ghost"
              style={styles.stopBtn}
              label={t('sounds.stop')}
              icon="stop"
              onPress={() => void stop()}
            />
          )}
          <Button
            style={styles.flex}
            icon={playing ? 'pause' : 'play'}
            label={playing ? t('sounds.pause') : t('sounds.play')}
            onPress={() => void (playing ? pause() : play())}
            disabled={!channels.length || !soundEnabled}
          />
        </View>
      }
    >
      <ScreenHeader title={t('sounds.title')} />
      <AppText color="textMuted">{t('sounds.subtitle')}</AppText>
      {!soundEnabled && (
        <AppText variant="label" color="care" accessibilityRole="alert">
          {t('sounds.soundOff')}
        </AppText>
      )}

      <View style={styles.grid}>
        {SOUND_IDS.map((id) => {
          const selected = channels.some((c) => c.id === id);
          const name = t(`sounds.names.${id}`);
          return (
            <PressableScale
              key={id}
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              accessibilityState={{ checked: selected }}
              onPress={() => onTile(id)}
              style={[styles.tile, { backgroundColor: selected ? colors.primary : colors.surface }]}
            >
              <View
                style={[styles.bubble, { backgroundColor: selected ? 'rgba(255,255,255,0.18)' : colors.primaryTint }]}
              >
                <Icon name={AMBIENT[id].icon} color={selected ? colors.onPrimary : colors.onPrimaryTint} size={26} />
              </View>
              <AppText variant="bodyStrong" color={selected ? 'onPrimary' : 'text'}>
                {name}
              </AppText>
              <AppText variant="caption" color={selected ? 'onPrimary' : 'textMuted'}>
                {selected ? (playing ? t('sounds.playing') : t('sounds.selected')) : ' '}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
      {notice && (
        <AppText variant="label" color="care" accessibilityRole="alert">
          {notice}
        </AppText>
      )}

      <Card style={styles.mixer}>
        <AppText variant="heading">{t('sounds.mixer')}</AppText>
        {channels.length === 0 ? (
          <AppText color="textMuted">{t('sounds.empty')}</AppText>
        ) : (
          channels.map((c) => {
            const name = t(`sounds.names.${c.id}`);
            return (
              <Animated.View
                key={c.id}
                entering={FadeIn.duration(motion.base)}
                exiting={FadeOut.duration(motion.fast)}
                layout={LinearTransition.duration(motion.base)}
                style={styles.channel}
              >
                <Icon name={AMBIENT[c.id].icon} color={colors.primary} />
                <View style={styles.flex}>
                  <AppText variant="label">{name}</AppText>
                  <Slider
                    style={styles.slider}
                    minimumValue={0}
                    maximumValue={1}
                    step={0.01}
                    value={c.volume}
                    onValueChange={(v) => setVolume(c.id, v)}
                    minimumTrackTintColor={colors.primary}
                    maximumTrackTintColor={colors.border}
                    thumbTintColor={colors.primary}
                    accessibilityLabel={t('sounds.volume', { name })}
                  />
                </View>
                <PressableScale
                  accessibilityLabel={t('sounds.remove', { name })}
                  onPress={() => onTile(c.id)}
                  style={[styles.remove, { backgroundColor: colors.surfaceAlt }]}
                >
                  <Icon name="close" color={colors.text} size={18} />
                </PressableScale>
              </Animated.View>
            );
          })
        )}
      </Card>

      <Card style={styles.mixer}>
        <View style={styles.timerHead}>
          <Icon name="timer" color={colors.primary} />
          <AppText variant="heading" style={styles.flex}>
            {t('sounds.timer')}
          </AppText>
        </View>
        <Segmented<number>
          accessibilityLabel={t('sounds.timer')}
          value={timerMinutes}
          onChange={setTimer}
          options={TIMER_OPTIONS.map((m) => ({
            value: m,
            label: m === 0 ? t('sounds.timerOff') : String(m),
          }))}
        />
        {timerEndsAt && playing ? (
          <AppText variant="label" color="textMuted" accessibilityLiveRegion="polite">
            {t('sounds.timerLeft', { time: fmt(timerEndsAt - Date.now()) })}
          </AppText>
        ) : timerMinutes ? (
          <AppText variant="caption" color="textMuted">
            {t('sounds.timerMinutes', { count: timerMinutes })}
          </AppText>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  stopBtn: { minWidth: 110 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.xs,
    minHeight: 120,
  },
  bubble: {
    width: touchTarget + 4,
    height: touchTarget + 4,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mixer: { gap: spacing.md },
  channel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  slider: { height: touchTarget, marginHorizontal: -6 },
  remove: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
