/**
 * The check-in summary the person may choose to share with the companion: a few numbers about
 * the last 7 days. Never notes, voice notes, names or exact dates.
 */
import { dailySeries, summarise } from '@/logic/insights';
import type { CheckIn } from '@/logic/mood';
import type { CheckinSummary } from './protocol';

const round1 = (n: number) => Math.round(n * 10) / 10;

export function buildCheckinSummary(checkins: CheckIn[], today: string): CheckinSummary | undefined {
  const series = dailySeries(checkins, today, 7);
  const s = summarise(series);
  if (s.checkinDays === 0) return undefined;
  const out: CheckinSummary = { days: s.checkinDays };
  if (s.avgMood !== null) out.avgMood = round1(s.avgMood);
  if (s.avgStress !== null) out.avgStress = round1(s.avgStress);
  if (s.typicalSleep) out.typicalSleep = s.typicalSleep;
  const t = series[series.length - 1];
  if (t?.mood != null) out.todayMood = t.mood;
  if (t?.stress != null) out.todayStress = t.stress;
  return out;
}
