import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DemoBadge } from '@/components/DemoBadge';
import { CalmColumns } from '@/components/charts/CalmColumns';
import { MoodChart } from '@/components/charts/MoodChart';
import { SleepBar } from '@/components/charts/SleepBar';
import { Icon, type IconName } from '@/components/icons/Icon';
import { LowMoodAlert } from '@/components/insights/LowMoodAlert';
import { Illustration } from '@/components/Illustration';
import { MoodFace } from '@/components/MoodFace';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { interpolate, patternMessages, pick } from '@/content/messages';
import {
  LOW_MOOD_ALERT_DAYS,
  MIN_DAYS_FOR_PATTERNS,
  calmMinutesSeries,
  dailySeries,
  findPatterns,
  lowMoodRun,
  moodLevelOf,
  summarise,
  type DayPoint,
} from '@/logic/insights';
import { useCalm } from '@/store/calm';
import { useCheckins } from '@/store/checkins';
import { useHealth } from '@/store/health';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { dayMonth, parseDay, shortDate } from '@/utils/dates';
import { dayKey } from '@/utils/time';
import { useLargeText } from '@/utils/useLargeText';

type Range = 7 | 30;

export default function Insights() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const checkins = useCheckins((s) => s.items);
  const calm = useCalm((s) => s.items);
  const [range, setRange] = useState<Range>(7);
  const large = useLargeText();
  useEffect(() => void useHealth.getState().refresh(), []);
  const today = dayKey(Date.now());

  const data = useMemo(() => {
    const series = dailySeries(checkins, today, range);
    const calmSeries = calmMinutesSeries(calm, today, range);
    const month = dailySeries(checkins, today, 30);
    const calmDays = new Set(calm.map((c) => c.day));
    return {
      series,
      summary: summarise(series),
      calmSeries,
      calmTotal: calmSeries.reduce((s, d) => s + d.minutes, 0),
      monthDays: month.filter((p) => p.mood !== null).length,
      patterns: findPatterns(month, calmDays),
      lowRun: lowMoodRun(checkins, today),
    };
  }, [checkins, calm, today, range]);

  if (!checkins.length) return <EmptyState />;

  const { series, summary } = data;
  const axisLabel = (i: number) => {
    const p = series[i]!;
    if (range === 7) return t(`weekdaysShort.${parseDay(p.day).getDay()}`);
    return i === series.length - 1
      ? t('insights.today')
      : (series.length - 1 - i) % 7 === 0
        ? dayMonth(p.day, t)
        : null;
  };

  return (
    <Screen>
      <View style={styles.head}>
        <AppText variant="title" accessibilityRole="header">
          {t('insights.title')}
        </AppText>
        <AppText color="textMuted">{t('insights.subtitle')}</AppText>
      </View>

      {data.lowRun >= LOW_MOOD_ALERT_DAYS && <LowMoodAlert days={data.lowRun} />}

      <Segmented<Range>
        accessibilityLabel={t('insights.range')}
        value={range}
        onChange={setRange}
        options={[
          { value: 7, label: t('insights.days7') },
          { value: 30, label: t('insights.days30') },
        ]}
      />

      <Animated.View key={range} entering={FadeIn.duration(250)} style={styles.stack}>
        <View style={[styles.tiles, large && styles.stacked]}>
          <StatTile
            label={t('insights.avgMood')}
            value={summary.avgMood !== null ? t(`checkin.mood${moodLevelOf(summary.avgMood)}`) : '—'}
            face={summary.avgMood !== null ? moodLevelOf(summary.avgMood) : undefined}
          />
          <StatTile
            label={t('insights.checkins')}
            value={t('insights.checkinsValue', { count: summary.checkinDays, days: range })}
            icon="calendar"
          />
          <StatTile label={t('insights.calmMinutes')} value={String(data.calmTotal)} icon="leaf" />
        </View>

        <MoodCard
          series={series}
          axisLabel={axisLabel}
          avg={summary.avgMood}
          count={summary.checkinDays}
          range={range}
        />

        <SleepCard counts={summary.sleepCounts} range={range} />

        <Card style={styles.card}>
          <CardTitle icon="leaf" title={t('insights.calmTitle')} />
          <AppText color="textMuted">{t('insights.calmTotal', { count: data.calmTotal })}</AppText>
          {data.calmTotal > 0 ? (
            <View
              accessible
              accessibilityLabel={data.calmSeries
                .filter((d) => d.minutes > 0)
                .map((d) => t('insights.calmDay', { day: shortDate(d.day, t), minutes: d.minutes }))
                .join('. ')}
            >
              <CalmColumns data={data.calmSeries} labelFor={axisLabel} />
            </View>
          ) : (
            <AppText variant="label" color="textMuted">
              {t('insights.calmEmpty')}
            </AppText>
          )}
        </Card>
      </Animated.View>

      <Card style={styles.card}>
        <CardTitle icon="sparkle" title={t('insights.patternsTitle')} />
        {data.monthDays < MIN_DAYS_FOR_PATTERNS ? (
          <AppText color="textMuted">{t('insights.patternsLocked', { count: MIN_DAYS_FOR_PATTERNS })}</AppText>
        ) : data.patterns.length === 0 ? (
          <AppText color="textMuted">{t('insights.patternsNone')}</AppText>
        ) : (
          data.patterns.map((p) => (
            <View key={p.id} style={styles.pattern}>
              <View style={styles.patternDot}>
                <Icon name="check" size={18} color={colors.primary} />
              </View>
              <AppText style={styles.flex}>
                {interpolate(pick(patternMessages[p.id], lang), {
                  ...p.values,
                  weekday: p.values.weekday !== undefined ? t(`weekdays.${p.values.weekday}`) : '',
                })}
              </AppText>
            </View>
          ))
        )}
        <AppText variant="caption" color="textMuted">
          {t('insights.patternsNote')}
        </AppText>
      </Card>

      <AppText variant="caption" color="textMuted">
        {t('common.disclaimer')}
      </AppText>
    </Screen>
  );
}

function MoodCard({
  series,
  axisLabel,
  avg,
  count,
  range,
}: {
  series: DayPoint[];
  axisLabel: (i: number) => string | null;
  avg: number | null;
  count: number;
  range: Range;
}) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string | null>(null);
  const [asList, setAsList] = useState(false);
  useEffect(() => setSelected(null), [range]);
  const sel = series.find((p) => p.day === selected);
  const describe = (p: DayPoint) =>
    p.mood === null
      ? `${shortDate(p.day, t)}: ${t('insights.noCheckin')}`
      : `${shortDate(p.day, t)}: ${t(`checkin.mood${p.mood}`)} · ${t('insights.sleepTitle')}: ${t(
          `checkin.sleep${p.sleep![0]!.toUpperCase()}${p.sleep!.slice(1)}`,
        )} · ${t('checkin.stressValue', { value: p.stress })}`;

  return (
    <Card style={styles.card}>
      <View style={styles.titleRow}>
        <CardTitle icon="insights" title={t('insights.moodTitle')} />
        <PressableScale
          accessibilityLabel={asList ? t('insights.showChart') : t('insights.showList')}
          onPress={() => setAsList((v) => !v)}
          style={styles.toggle}
        >
          <AppText variant="label" color="primary" weight="semibold">
            {asList ? t('insights.showChart') : t('insights.showList')}
          </AppText>
        </PressableScale>
      </View>
      {asList ? (
        <View style={styles.list}>
          {[...series].reverse().map((p) => (
            <View key={p.day} style={styles.listRow} accessible accessibilityLabel={describe(p)}>
              {p.mood !== null ? <MoodFace level={p.mood as 1} size={28} /> : <View style={styles.listGap} />}
              <View style={styles.flex}>
                <AppText variant="label" weight="semibold">
                  {shortDate(p.day, t)}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {p.mood === null
                    ? t('insights.noCheckin')
                    : `${t(`checkin.mood${p.mood}`)} · ${t(`checkin.sleep${p.sleep![0]!.toUpperCase()}${p.sleep!.slice(1)}`)} · ${t('checkin.stressValue', { value: p.stress })}`}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('insights.moodChartLabel', {
              days: range,
              count,
              avg: avg !== null ? t(`checkin.mood${moodLevelOf(avg)}`) : '—',
            })}
            accessibilityHint={t('insights.showList')}
          >
            <MoodChart
              series={series}
              selected={selected}
              onSelect={setSelected}
              labelFor={(_, i) => axisLabel(i)}
              dayLabel={describe}
            />
          </View>
          {sel ? (
            <View style={styles.detail} accessibilityLiveRegion="polite">
              {sel.mood !== null ? <MoodFace level={sel.mood as 1} size={28} /> : null}
              <AppText variant="label" style={styles.flex}>
                {describe(sel)}
              </AppText>
            </View>
          ) : null}
        </>
      )}
    </Card>
  );
}

function SleepCard({ counts, range }: { counts: Record<'poor' | 'okay' | 'good', number>; range: Range }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const snapshot = useHealth((s) => s.snapshot);
  const source = useSettings((s) => s.healthSource);
  const total = counts.poor + counts.okay + counts.good;
  const today = dayKey(Date.now());
  const bandNights = snapshot
    ? Object.entries(snapshot.sleepByDay)
        .filter(([day]) => dayRangeHas(today, range, day))
        .map(([, m]) => m)
    : [];
  const bandAvg = bandNights.length ? bandNights.reduce((a, b) => a + b, 0) / bandNights.length : null;

  return (
    <Card style={styles.card}>
      <CardTitle icon="moon" title={t('insights.sleepTitle')} />
      {total > 0 ? (
        <>
          <AppText variant="label" color="textMuted">
            {t('insights.sleepFromCheckins')}
          </AppText>
          <SleepBar
            counts={counts}
            labels={{ poor: t('checkin.sleepPoor'), okay: t('checkin.sleepOkay'), good: t('checkin.sleepGood') }}
            nights={(n) => t('insights.sleepNights', { count: n })}
          />
        </>
      ) : (
        <AppText color="textMuted">{t('insights.sleepNoData')}</AppText>
      )}
      {bandAvg !== null && (
        <View style={styles.bandRow}>
          <Icon name="band" size={22} color={colors.primary} />
          <View style={styles.flex}>
            <View style={styles.badgeRow}>
              <AppText variant="label" color="textMuted">
                {t('insights.bandSleep')}
              </AppText>
              {source === 'demo' && <DemoBadge />}
            </View>
            <AppText variant="bodyStrong">
              {t('insights.bandSleepValue', { hours: Math.floor(bandAvg / 60), minutes: Math.round(bandAvg % 60) })}
            </AppText>
          </View>
        </View>
      )}
    </Card>
  );
}

const dayRangeHas = (today: string, days: number, day: string) => {
  const diff = (parseDay(today).getTime() - parseDay(day).getTime()) / 86_400_000;
  return diff >= 0 && diff < days;
};

function CardTitle({ icon, title }: { icon: IconName; title: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.cardTitle}>
      <Icon name={icon} size={20} color={colors.primary} />
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
    </View>
  );
}

function StatTile({
  label,
  value,
  icon,
  face,
}: {
  label: string;
  value: string;
  icon?: IconName;
  face?: 1 | 2 | 3 | 4 | 5;
}) {
  const { colors, shadow } = useTheme();
  const large = useLargeText();
  return (
    <View
      style={[styles.tile, { backgroundColor: colors.surface }, shadow.soft]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      {face ? <MoodFace level={face} size={28} /> : icon ? <Icon name={icon} size={24} color={colors.primary} /> : null}
      <AppText variant="bodyStrong" numberOfLines={large ? undefined : 2}>
        {value}
      </AppText>
      <AppText variant="caption" color="textMuted" numberOfLines={2}>
        {label}
      </AppText>
    </View>
  );
}

function EmptyState() {
  const { t } = useTranslation();
  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header">
        {t('insights.title')}
      </AppText>
      <Card style={[styles.card, styles.empty]}>
        <Illustration kind="personal" size={160} />
        <AppText variant="heading" align="center">
          {t('insights.emptyTitle')}
        </AppText>
        <AppText color="textMuted" align="center">
          {t('insights.emptyBody')}
        </AppText>
        <Button label={t('insights.emptyCta')} onPress={() => router.push('/checkin')} style={styles.stretch} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xxs },
  stack: { gap: spacing.lg },
  flex: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  stacked: { flexDirection: 'column' },
  tile: { flex: 1, borderRadius: radius.card, padding: spacing.md, gap: spacing.xxs, minHeight: 112 },
  card: { gap: spacing.md },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggle: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.xs },
  detail: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  list: { gap: spacing.xs },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  listGap: { width: 28 },
  pattern: { flexDirection: 'row', gap: spacing.sm },
  patternDot: { paddingTop: 3 },
  bandRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  empty: { alignItems: 'center' },
});
