import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Segmented } from '@/components/Segmented';
import { phaseCue, prepareBreathingCues, releaseBreathingCues, secondTick, stopVoice } from '@/audio/breathingCues';
import {
  PATTERNS,
  SESSION_MINUTES,
  phaseAt,
  sessionSeconds,
  targetScale,
  type PatternId,
  type SessionMinutes,
} from '@/logic/breathing';
import { useCalm } from '@/store/calm';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { decorative } from '@/utils/a11y';
import { feedback } from '@/utils/feedback';

type Status = 'idle' | 'running' | 'paused' | 'done';
const SIZE = 264;
const MIN_SCALE = 0.55;
const KEEP_AWAKE_TAG = 'breathe';

const fmt = (s: number) => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

export default function Breathe() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const soundEnabled = useSettings((s) => s.soundEnabled);
  const reduceMotion = useReducedMotion();

  const [patternId, setPatternId] = useState<PatternId>('calm');
  const [minutes, setMinutes] = useState<SessionMinutes>(2);
  const [status, setStatus] = useState<Status>('idle');
  const [elapsed, setElapsed] = useState(0);

  const pattern = PATTERNS[patternId];
  const total = sessionSeconds(pattern, minutes);
  const state = phaseAt(pattern, minutes, elapsed);

  const scale = useSharedValue(MIN_SCALE);
  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.15 + scale.value * 0.95 }],
    opacity: 0.35 + (scale.value - MIN_SCALE) * 0.6,
  }));

  // Timing is driven by the wall clock, so it never drifts.
  const accumulated = useRef(0);
  const resumedAt = useRef<number | null>(null);
  const lastPhaseKey = useRef<string>('');
  const lastCount = useRef<number>(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const now = () => accumulated.current + (resumedAt.current ? (Date.now() - resumedAt.current) / 1000 : 0);

  const animateTo = useCallback(
    (kind: Parameters<typeof targetScale>[0], seconds: number) => {
      const target = targetScale(kind) === 1 ? 1 : MIN_SCALE;
      scale.value = reduceMotion
        ? target
        : withTiming(target, { duration: Math.max(200, seconds * 1000), easing: Easing.inOut(Easing.sin) });
    },
    [reduceMotion, scale],
  );

  const stopTicking = () => {
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
  };

  const loop = useCallback(() => {
    const e = now();
    const s = phaseAt(pattern, minutes, e);
    setElapsed(e);
    if (s.done) {
      stopTicking();
      resumedAt.current = null;
      accumulated.current = total;
      setStatus('done');
      stopVoice();
      feedback.success();
      void useCalm.getState().add('breathing', total);
      void deactivateKeepAwake(KEEP_AWAKE_TAG);
      animateTo('exhale', 1.2);
      return;
    }
    const key = `${s.cycle}:${s.phaseIndex}`;
    if (key !== lastPhaseKey.current) {
      lastPhaseKey.current = key;
      lastCount.current = s.countdown;
      phaseCue(s.phase);
      animateTo(s.phase.kind, s.phase.seconds - s.phaseElapsed);
    } else if (s.countdown !== lastCount.current) {
      lastCount.current = s.countdown;
      secondTick(s.phase);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pattern, minutes, total, animateTo]);

  const start = async () => {
    accumulated.current = 0;
    lastPhaseKey.current = '';
    setElapsed(0);
    await prepareBreathingCues().catch(() => undefined);
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    resumedAt.current = Date.now();
    setStatus('running');
    loop();
    tick.current = setInterval(loop, 100);
  };

  const pause = () => {
    accumulated.current = now();
    resumedAt.current = null;
    stopTicking();
    stopVoice();
    cancelAnimation(scale);
    setStatus('paused');
    feedback.light();
  };

  const resume = () => {
    resumedAt.current = Date.now();
    const s = phaseAt(pattern, minutes, accumulated.current);
    animateTo(s.phase.kind, s.phase.seconds - s.phaseElapsed);
    setStatus('running');
    tick.current = setInterval(loop, 100);
  };

  const end = () => {
    const spent = now();
    stopTicking();
    resumedAt.current = null;
    stopVoice();
    void useCalm.getState().add('breathing', spent);
    void deactivateKeepAwake(KEEP_AWAKE_TAG);
    cancelAnimation(scale);
    scale.value = withTiming(MIN_SCALE, { duration: 400 });
    setStatus('idle');
    setElapsed(0);
  };

  // Clean up when leaving the screen.
  useEffect(
    () => () => {
      stopTicking();
      releaseBreathingCues();
      void deactivateKeepAwake(KEEP_AWAKE_TAG);
    },
    [],
  );

  const active = status === 'running' || status === 'paused';
  const phaseLabel = active ? t(`breathe.phase.${state.phase.kind}`) : '';
  const ring = 2 * Math.PI * (SIZE / 2 - 4);

  return (
    <Screen
      edges={['top', 'bottom']}
      contentStyle={styles.content}
      footer={
        status === 'idle' ? (
          <Button label={t('breathe.start')} icon="play" onPress={() => void start()} />
        ) : status === 'done' ? (
          <View style={styles.row}>
            <Button variant="ghost" style={styles.flex} label={t('breathe.again')} onPress={() => setStatus('idle')} />
            <Button
              style={styles.flex}
              label={t('breathe.finish')}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            />
          </View>
        ) : (
          <View style={styles.row}>
            <Button variant="ghost" style={styles.flex} label={t('breathe.stop')} onPress={end} />
            <Button
              style={styles.flex}
              icon={status === 'running' ? 'pause' : 'play'}
              label={status === 'running' ? t('breathe.pause') : t('breathe.resume')}
              onPress={status === 'running' ? pause : resume}
            />
          </View>
        )
      }
    >
      <ScreenHeader title={t('breathe.title')} />

      {status === 'idle' && (
        <Animated.View entering={FadeIn.duration(250)} style={styles.setup}>
          <AppText color="textMuted">{t('breathe.subtitle')}</AppText>
          <View style={styles.group}>
            <AppText variant="label" color="textMuted">
              {t('breathe.pattern')}
            </AppText>
            <Segmented<PatternId>
              accessibilityLabel={t('breathe.pattern')}
              value={patternId}
              onChange={setPatternId}
              options={(['calm', 'box', 'relax'] as const).map((id) => ({
                value: id,
                label: t(`breathe.patterns.${id}`),
              }))}
            />
            <AppText variant="caption" color="textMuted">
              {t(`breathe.patternHints.${patternId}`)}
            </AppText>
          </View>
          <View style={styles.group}>
            <AppText variant="label" color="textMuted">
              {t('breathe.length')}
            </AppText>
            <Segmented<SessionMinutes>
              accessibilityLabel={t('breathe.length')}
              value={minutes}
              onChange={setMinutes}
              options={SESSION_MINUTES.map((m) => ({ value: m, label: t('breathe.minutes', { count: m }) }))}
            />
          </View>
          {!soundEnabled && (
            <AppText variant="caption" color="textMuted">
              {t('breathe.cuesOff')}
            </AppText>
          )}
        </Animated.View>
      )}

      <View
        style={styles.stage}
        accessible
        accessibilityRole="timer"
        accessibilityLabel={
          active ? t('breathe.circleLabel', { phase: phaseLabel, count: state.countdown }) : t('breathe.title')
        }
      >
        <View style={{ width: SIZE, height: SIZE }} {...decorative}>
          <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={SIZE / 2 - 4}
              stroke={colors.surfaceAlt}
              strokeWidth={4}
              fill="none"
            />
            {active && (
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={SIZE / 2 - 4}
                stroke={colors.primary}
                strokeWidth={4}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${ring} ${ring}`}
                strokeDashoffset={ring * (1 - state.progress)}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            )}
          </Svg>
          <Animated.View style={[styles.halo, { backgroundColor: colors.primaryTint }, haloStyle]} />
          <Animated.View style={[styles.circle, { backgroundColor: colors.primary }, circleStyle]}>
            <View style={[styles.inner, { backgroundColor: colors.onPrimary }]} />
          </Animated.View>
          <View style={styles.center}>
            {active ? (
              <>
                <AppText variant="heading" color="onPrimary" align="center" accessibilityLiveRegion="polite">
                  {phaseLabel}
                </AppText>
                <AppText variant="display" color="onPrimary" align="center">
                  {state.countdown}
                </AppText>
              </>
            ) : null}
          </View>
        </View>
        {active && (
          <AppText variant="label" color="textMuted" align="center">
            {t('breathe.remaining', { time: fmt(total - elapsed) })}
          </AppText>
        )}
      </View>

      {status === 'done' && (
        <Animated.View entering={FadeIn.duration(300)}>
          <Card tone="primaryTint" style={styles.doneCard}>
            <AppText variant="title" color="onPrimaryTint">
              {t('breathe.doneTitle')}
            </AppText>
            <AppText color="onPrimaryTint">{t('breathe.doneBody', { time: fmt(total) })}</AppText>
          </Card>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  setup: { gap: spacing.lg },
  group: { gap: spacing.xs },
  content: { flexGrow: 1 },
  stage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.md },
  halo: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: SIZE - 24,
    height: SIZE - 24,
    borderRadius: (SIZE - 24) / 2,
  },
  circle: {
    position: 'absolute',
    top: 24,
    left: 24,
    width: SIZE - 48,
    height: SIZE - 48,
    borderRadius: (SIZE - 48) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: { width: '62%', height: '62%', borderRadius: 999, opacity: 0.08 },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  doneCard: { gap: spacing.xs },
});
