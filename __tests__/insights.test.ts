import {
  calmMinutesSeries,
  dailySeries,
  dayRange,
  findPatterns,
  lowMoodRun,
  shouldShowLowMoodAlert,
  summarise,
} from '@/logic/insights';
import { previousDay, type CheckIn, type Sleep } from '@/logic/mood';

const TODAY = '2026-12-08';
let n = 0;
const ci = (day: string, mood: number, sleep: Sleep = 'okay', stress = 2, hour = 20): CheckIn => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return {
    id: `c${n++}`,
    day,
    createdAt: new Date(y, m - 1, d, hour).getTime(),
    mood: mood as CheckIn['mood'],
    sleep,
    stress: stress as CheckIn['stress'],
  };
};
const daysBack = (k: number) => {
  let d = TODAY;
  for (let i = 0; i < k; i++) d = previousDay(d);
  return d;
};

describe('low-mood alert (3+ days in a row)', () => {
  it('fires after three consecutive low days ending today', () => {
    const list = [ci(daysBack(2), 2), ci(daysBack(1), 1), ci(TODAY, 2)];
    expect(lowMoodRun(list, TODAY)).toBe(3);
    expect(shouldShowLowMoodAlert(list, TODAY)).toBe(true);
  });

  it('still fires when the run ends yesterday (no check-in yet today)', () => {
    const list = [ci(daysBack(3), 1), ci(daysBack(2), 2), ci(daysBack(1), 2)];
    expect(shouldShowLowMoodAlert(list, TODAY)).toBe(true);
  });

  it('does not fire for only two low days', () => {
    expect(shouldShowLowMoodAlert([ci(daysBack(1), 1), ci(TODAY, 2)], TODAY)).toBe(false);
  });

  it('a better day breaks the run', () => {
    const list = [ci(daysBack(3), 1), ci(daysBack(2), 4), ci(daysBack(1), 2), ci(TODAY, 2)];
    expect(lowMoodRun(list, TODAY)).toBe(2);
    expect(shouldShowLowMoodAlert(list, TODAY)).toBe(false);
  });

  it('a missed day breaks the run', () => {
    const list = [ci(daysBack(4), 1), ci(daysBack(3), 1), ci(daysBack(1), 2), ci(TODAY, 2)];
    expect(lowMoodRun(list, TODAY)).toBe(2);
  });

  it('an old run does not keep alerting', () => {
    const list = [ci(daysBack(6), 1), ci(daysBack(5), 1), ci(daysBack(4), 1)];
    expect(shouldShowLowMoodAlert(list, TODAY)).toBe(false);
  });

  it('uses the latest check-in of a day', () => {
    const list = [ci(daysBack(2), 2), ci(daysBack(1), 2), ci(TODAY, 1, 'okay', 2, 9), ci(TODAY, 4, 'okay', 2, 21)];
    expect(lowMoodRun(list, TODAY)).toBe(0);
  });
});

describe('series and summary', () => {
  it('builds a 7-day range ending today, with gaps as null', () => {
    const s = dailySeries([ci(TODAY, 4), ci(daysBack(3), 2, 'poor')], TODAY, 7);
    expect(s).toHaveLength(7);
    expect(s[6]!.day).toBe(TODAY);
    expect(s[6]!.mood).toBe(4);
    expect(s[5]!.mood).toBeNull();
    expect(s[3]!.sleep).toBe('poor');
  });

  it('dayRange crosses month boundaries', () => {
    expect(dayRange('2026-03-02', 3)).toEqual(['2026-02-28', '2026-03-01', '2026-03-02']);
  });

  it('summarises mood, stress and sleep', () => {
    const s = summarise(
      dailySeries([ci(TODAY, 4, 'good', 2), ci(daysBack(1), 2, 'poor', 4), ci(daysBack(2), 3, 'poor', 3)], TODAY, 7),
    );
    expect(s.checkinDays).toBe(3);
    expect(s.avgMood).toBeCloseTo(3);
    expect(s.avgStress).toBeCloseTo(3);
    expect(s.sleepCounts).toEqual({ poor: 2, okay: 0, good: 1 });
    expect(s.typicalSleep).toBe('poor');
  });

  it('empty history gives nulls, not NaN', () => {
    const s = summarise(dailySeries([], TODAY, 7));
    expect(s.avgMood).toBeNull();
    expect(s.typicalSleep).toBeNull();
  });

  it('adds up calm minutes per day', () => {
    const m = calmMinutesSeries(
      [
        { day: TODAY, seconds: 120 },
        { day: TODAY, seconds: 300 },
        { day: daysBack(1), seconds: 60 },
      ],
      TODAY,
      7,
    );
    expect(m[6]!.minutes).toBe(7);
    expect(m[5]!.minutes).toBe(1);
    expect(m[0]!.minutes).toBe(0);
  });
});

describe('patterns', () => {
  it('needs enough data', () => {
    expect(findPatterns(dailySeries([ci(TODAY, 1, 'poor'), ci(daysBack(1), 1, 'poor')], TODAY, 7))).toEqual([]);
  });

  it('finds "low mood often follows poor sleep"', () => {
    const list = [
      ci(daysBack(0), 2, 'poor'),
      ci(daysBack(1), 1, 'poor'),
      ci(daysBack(2), 2, 'poor'),
      ci(daysBack(3), 4, 'good'),
      ci(daysBack(4), 4, 'okay'),
      ci(daysBack(5), 5, 'good'),
    ];
    const ids = findPatterns(dailySeries(list, TODAY, 7)).map((p) => p.id);
    expect(ids).toContain('lowMoodAfterPoorSleep');
    // only 2 good-sleep days: below the 3-day minimum, so no claim about good sleep yet
    expect(ids).not.toContain('betterMoodAfterGoodSleep');
  });

  it('finds stress and calm-day patterns', () => {
    const list = [
      ci(daysBack(0), 2, 'okay', 5),
      ci(daysBack(1), 2, 'okay', 4),
      ci(daysBack(2), 3, 'okay', 4),
      ci(daysBack(3), 4, 'okay', 1),
      ci(daysBack(4), 4, 'okay', 2),
      ci(daysBack(5), 5, 'okay', 2),
    ];
    const calm = new Set([daysBack(3), daysBack(4), daysBack(5)]);
    const ids = findPatterns(dailySeries(list, TODAY, 7), calm).map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['stressLowersMood', 'calmDaysBetter']));
  });

  it('does not invent patterns from steady data', () => {
    const list = Array.from({ length: 10 }, (_, i) =>
      ci(daysBack(i), 3, (['poor', 'okay', 'good'] as Sleep[])[i % 3], 2 + (i % 3)),
    );
    expect(findPatterns(dailySeries(list, TODAY, 30))).toEqual([]);
  });
});
