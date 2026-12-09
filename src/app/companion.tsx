/**
 * AI companion (Phase 6, optional).
 *
 * First visit: a plain explanation of what it is and what leaves the phone, then an explicit
 * "Turn on". After that: a simple chat. Messages about self-harm are caught on the phone and
 * answered with helplines instead of being sent. The chat lives in memory only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/icons/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ToggleRow } from '@/components/SettingRow';
import { COMPANION_URL, companionAvailable } from '@/companion/config';
import { COMPANION_LIMITS } from '@/companion/protocol';
import { companionMessages, interpolate, pick } from '@/content/messages';
import { useCompanion, type ChatItem } from '@/store/companion';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, radius, spacing, touchTarget, typeScale } from '@/theme/tokens';
import { HELPLINES, callNumber } from '@/utils/phone';

export default function Companion() {
  const enabled = useSettings((s) => s.companionEnabled);
  if (!companionAvailable) return <Unavailable />;
  return enabled ? <Chat /> : <Intro />;
}

function Unavailable() {
  const { t } = useTranslation();
  return (
    <Screen>
      <ScreenHeader title={t('companion.title')} />
      <AppText color="textMuted">{t('companion.unavailable')}</AppText>
    </Screen>
  );
}

function Intro() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const share = useSettings((s) => s.companionShareSummary);
  const update = useSettings((s) => s.update);
  const points: { icon: IconName; text: string; care?: boolean }[] = [
    { icon: 'info', text: pick(companionMessages.notCounsellor, lang) },
    { icon: 'lock', text: pick(companionMessages.whatIsSent, lang) },
    { icon: 'trash', text: pick(companionMessages.notKept, lang) },
    { icon: 'heart', text: pick(companionMessages.safetyFirst, lang), care: true },
  ];
  return (
    <Screen
      footer={
        <>
          <Button icon="chat" label={t('companion.turnOn')} onPress={() => update({ companionEnabled: true })} />
          <Button variant="ghost" size="md" label={t('companion.notNow')} onPress={() => router.back()} />
        </>
      }
    >
      <ScreenHeader />
      <View style={styles.introHead}>
        <AppText variant="title">{pick(companionMessages.introTitle, lang)}</AppText>
        <AppText color="textMuted">{pick(companionMessages.introBody, lang)}</AppText>
      </View>
      <Card style={styles.points}>
        {points.map((p) => (
          <Point key={p.icon} {...p} />
        ))}
      </Card>
      <Card padded={false} style={styles.toggleCard}>
        <ToggleRow
          icon="insights"
          label={t('companion.shareSummary')}
          hint={t('companion.shareSummaryHint')}
          value={share}
          onChange={(v) => update({ companionShareSummary: v })}
        />
      </Card>
    </Screen>
  );
}

function Point({ icon, text, care }: { icon: IconName; text: string; care?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.point}>
      <Icon name={icon} color={care ? colors.care : colors.primary} />
      <AppText style={styles.flex}>{text}</AppText>
    </View>
  );
}

function Chat() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const lang = useSettings((s) => s.language);
  const name = useSettings((s) => s.name);
  const items = useCompanion((s) => s.items);
  const sending = useCompanion((s) => s.sending);
  const error = useCompanion((s) => s.error);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(id);
  }, [items.length, sending, error]);

  const canSend = draft.trim().length > 0 && !sending;
  const submit = () => {
    if (!canSend) return;
    const text = draft;
    setDraft('');
    void useCompanion.getState().send(text, COMPANION_URL);
  };
  const left = COMPANION_LIMITS.maxChars - draft.length;
  const greeting = name
    ? interpolate(pick(companionMessages.greetingWithName, lang), { name })
    : pick(companionMessages.greeting, lang);

  return (
    <Screen
      scroll={false}
      contentStyle={styles.chatContent}
      footer={
        <View role="form" aria-label={t('companion.inputLabel')}>
          <View style={[styles.composer, { backgroundColor: colors.surfaceAlt }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={t('companion.placeholder')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('companion.inputLabel')}
              multiline
              maxLength={COMPANION_LIMITS.maxChars}
              maxFontSizeMultiplier={maxFontScale}
              style={[styles.input, { color: colors.text, fontFamily: font('regular'), fontSize: typeScale.body.size }]}
            />
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('companion.send')}
              disabled={!canSend}
              onPress={submit}
              style={[styles.sendBtn, { backgroundColor: canSend ? colors.primary : colors.border }]}
            >
              <Icon name="send" color={canSend ? colors.onPrimary : colors.textMuted} size={22} />
            </PressableScale>
          </View>
          {left <= 100 ? (
            <AppText variant="caption" color="textMuted" style={styles.counter}>
              {t('companion.charsLeft', { count: left })}
            </AppText>
          ) : null}
        </View>
      }
    >
      <View style={styles.chatHeader}>
        <View style={styles.flex}>
          <ScreenHeader title={t('companion.title')} />
        </View>
        {items.length > 0 ? (
          <Button
            variant="ghost"
            size="md"
            label={t('companion.clear')}
            onPress={() => useCompanion.getState().clear()}
          />
        ) : null}
      </View>
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        accessibilityLiveRegion="polite"
      >
        <View style={[styles.badge, { backgroundColor: colors.surfaceAlt }]}>
          <Icon name="info" color={colors.textMuted} size={16} />
          <AppText variant="caption" color="textMuted" style={styles.flexShrink}>
            {t('companion.badge')} · {t('companion.notStored')}
          </AppText>
        </View>
        <Bubble from="assistant" text={greeting} />
        {items.map((item) => (
          <Item key={item.id} item={item} />
        ))}
        {sending ? (
          <View style={styles.thinking} accessibilityRole="progressbar" accessibilityLabel={t('companion.thinking')}>
            <ActivityIndicator color={colors.primary} />
            <AppText variant="caption" color="textMuted">
              {t('companion.thinking')}
            </AppText>
          </View>
        ) : null}
        {error ? (
          <Card tone="surfaceAlt" elevated={false} style={styles.errorCard}>
            <AppText accessibilityRole="alert">
              {t(
                {
                  offline: 'companion.errorOffline',
                  busy: 'companion.errorBusy',
                  limit: 'companion.errorLimit',
                  server: 'companion.errorServer',
                }[error],
              )}
            </AppText>
            {error !== 'limit' ? (
              <Button
                variant="secondary"
                size="md"
                label={t('companion.retry')}
                onPress={() => void useCompanion.getState().retry(COMPANION_URL)}
              />
            ) : null}
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Item({ item }: { item: ChatItem }) {
  const lang = useSettings((s) => s.language);
  switch (item.kind) {
    case 'user':
      return <Bubble from="user" text={item.text} />;
    case 'assistant':
      return <Bubble from="assistant" text={item.text} />;
    case 'declined':
      return <Bubble from="assistant" text={pick(companionMessages.declined, lang)} />;
    case 'safety':
      return <SafetyCard />;
  }
}

function Bubble({ from, text }: { from: 'user' | 'assistant'; text: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const mine = from === 'user';
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      style={[
        styles.bubble,
        mine
          ? [styles.mine, { backgroundColor: colors.primary }]
          : [styles.theirs, { backgroundColor: colors.surface, borderColor: colors.border }],
      ]}
      accessible
      accessibilityLabel={`${mine ? t('companion.you') : t('companion.companion')}: ${text}`}
    >
      <AppText color={mine ? 'onPrimary' : 'text'} selectable>
        {text}
      </AppText>
    </Animated.View>
  );
}

function SafetyCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  return (
    <Animated.View entering={FadeInDown.duration(260)}>
      <Card tone="careTint" style={styles.safety}>
        <View style={styles.point}>
          <Icon name="heart" color={colors.care} />
          <AppText variant="heading" color="onCareTint" style={styles.flex} accessibilityRole="alert">
            {pick(companionMessages.safetyTitle, lang)}
          </AppText>
        </View>
        <AppText color="onCareTint">{pick(companionMessages.safetyBody, lang)}</AppText>
        <Button
          variant="care"
          icon="phone"
          label={t('companion.callTeleManas')}
          onPress={() => void callNumber(HELPLINES.teleManas)}
        />
        <Button
          variant="careSoft"
          size="md"
          icon="phone"
          label={t('companion.call112')}
          onPress={() => void callNumber(HELPLINES.emergency)}
        />
        <Button variant="ghost" size="md" label={t('companion.moreHelp')} onPress={() => router.push('/help')} />
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  introHead: { gap: spacing.xs },
  points: { gap: spacing.md },
  point: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  toggleCard: { paddingHorizontal: spacing.md },
  chatContent: { paddingBottom: 0, gap: spacing.sm },
  chatHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  list: { gap: spacing.sm, paddingBottom: spacing.md },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    marginBottom: spacing.xs,
  },
  bubble: { maxWidth: '86%', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', borderWidth: StyleSheet.hairlineWidth, borderBottomLeftRadius: 6 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  errorCard: { gap: spacing.sm },
  safety: { gap: spacing.sm },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    borderRadius: radius.md,
    padding: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: touchTarget,
    maxHeight: 140,
    paddingHorizontal: spacing.sm,
    paddingTop: 12,
    paddingBottom: 12,
  },
  sendBtn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: { textAlign: 'right', marginTop: spacing.xxs },
});
