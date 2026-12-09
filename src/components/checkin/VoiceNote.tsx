/**
 * Optional voice note for the check-in. The recording is kept as a temporary file until the
 * check-in is finished, then encrypted (see storage/voiceNotes.ts). Max 2 minutes.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme/tokens';
import { feedback } from '@/utils/feedback';

const MAX_MS = 120_000;

export interface PendingVoiceNote {
  uri: string;
  durationMs: number;
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

interface Props {
  value: PendingVoiceNote | null;
  onChange: (v: PendingVoiceNote | null) => void;
}

export function VoiceNote(props: Props) {
  const { t } = useTranslation();
  if (Platform.OS === 'web') {
    return (
      <AppText variant="caption" color="textMuted">
        {t('checkin.voiceUnavailable')}
      </AppText>
    );
  }
  return <NativeVoiceNote {...props} />;
}

function NativeVoiceNote({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rec = useAudioRecorderState(recorder, 250);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [error, setError] = useState<string | null>(null);
  const stopping = useRef(false);

  const pulse = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const stop = async () => {
    if (stopping.current) return;
    stopping.current = true;
    try {
      const duration = recorder.currentTime * 1000;
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      cancelAnimation(pulse);
      pulse.value = withTiming(1);
      feedback.light();
      if (recorder.uri) onChange({ uri: recorder.uri, durationMs: Math.min(duration || rec.durationMillis, MAX_MS) });
    } finally {
      stopping.current = false;
    }
  };

  const start = async () => {
    setError(null);
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError(t('checkin.voiceDenied'));
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record({ forDuration: MAX_MS / 1000 });
    feedback.light();
    pulse.value = withRepeat(withTiming(1.12, { duration: 700 }), -1, true);
  };

  // Recorder stops itself at MAX_MS; pick up the file when that happens.
  useEffect(() => {
    if (!rec.isRecording && rec.durationMillis >= MAX_MS - 500 && !value && recorder.uri) void stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec.isRecording]);

  // Stop recording if the screen goes away mid-recording.
  useEffect(
    () => () => {
      if (recorder.isRecording) void recorder.stop().catch(() => undefined);
    },
    [recorder],
  );

  const togglePlay = () => {
    if (!value) return;
    if (status.playing) {
      player.pause();
      return;
    }
    if (!status.isLoaded || status.didJustFinish || status.currentTime >= status.duration - 0.05) {
      player.replace({ uri: value.uri });
      void player.seekTo(0);
    }
    player.play();
  };

  if (value) {
    return (
      <View style={[styles.saved, { backgroundColor: colors.primaryTint }]}>
        <PressableScale
          accessibilityLabel={status.playing ? t('checkin.voicePause') : t('checkin.voicePlay')}
          onPress={togglePlay}
          style={[styles.round, { backgroundColor: colors.primary }]}
        >
          <Icon name={status.playing ? 'pause' : 'play'} color={colors.onPrimary} size={20} />
        </PressableScale>
        <AppText variant="label" color="onPrimaryTint" style={styles.flex}>
          {t('checkin.voiceSaved', { time: fmt(value.durationMs) })}
        </AppText>
        <PressableScale
          accessibilityLabel={t('checkin.voiceRemove')}
          onPress={() => {
            player.pause();
            onChange(null);
          }}
          style={styles.round}
        >
          <Icon name="trash" color={colors.onPrimaryTint} size={22} />
        </PressableScale>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <PressableScale
        haptic="none"
        accessibilityLabel={rec.isRecording ? t('checkin.voiceStop') : t('checkin.voiceRecord')}
        onPress={() => void (rec.isRecording ? stop() : start())}
        style={[styles.recordBtn, { backgroundColor: rec.isRecording ? colors.careTint : colors.surfaceAlt }]}
      >
        <Animated.View
          style={[styles.round, { backgroundColor: rec.isRecording ? colors.care : colors.primary }, pulseStyle]}
        >
          <Icon
            name={rec.isRecording ? 'stop' : 'mic'}
            color={rec.isRecording ? colors.onCare : colors.onPrimary}
            size={20}
          />
        </Animated.View>
        <AppText variant="bodyStrong" color={rec.isRecording ? 'onCareTint' : 'text'} accessibilityLiveRegion="polite">
          {rec.isRecording ? t('checkin.voiceRecording', { time: fmt(rec.durationMillis) }) : t('checkin.voiceRecord')}
        </AppText>
      </PressableScale>
      {error && (
        <AppText variant="caption" color="care" accessibilityRole="alert">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  flex: { flex: 1 },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.xs,
    paddingRight: spacing.md,
    minHeight: touchTarget + 12,
  },
  saved: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, padding: spacing.xs },
  round: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
