import { assessCheckIn, currentStreak, latestPerDay, previousDay, type CheckIn } from '@/logic/mood';

describe('assessCheckIn', () => {
  it('low mood → counsellor shown first', () => {
    const a = assessCheckIn({ mood: 2, sleep: 'okay', stress: 2 });
    expect(a.tone).toBe('low');
    expect(a.suggestCounsellor).toBe(true);
    expect(a.actions[0]).toBe('talk');
  });

  it('stress 4+ → counsellor shown even with okay mood', () => {
    const a = assessCheckIn({ mood: 3, sleep: 'good', stress: 4 });
    expect(a.tone).toBe('stressed');
    expect(a.suggestCounsellor).toBe(true);
    expect(a.actions).toEqual(expect.arrayContaining(['talk', 'breathe']));
  });

  it('low mood + high stress → heavy', () => {
    expect(assessCheckIn({ mood: 1, sleep: 'poor', stress: 5 }).tone).toBe('heavy');
  });

  it('stress 3 is not high stress', () => {
    const a = assessCheckIn({ mood: 3, sleep: 'okay', stress: 3 });
    expect(a.suggestCounsellor).toBe(false);
    expect(a.actions).toContain('breathe');
    expect(a.actions).not.toContain('talk');
  });

  it('poor sleep with middling mood → tired, sleep sounds suggested', () => {
    const a = assessCheckIn({ mood: 3, sleep: 'poor', stress: 2 });
    expect(a.tone).toBe('tired');
    expect(a.actions).toContain('sleepSounds');
  });

  it('great day', () => {
    const a = assessCheckIn({ mood: 5, sleep: 'good', stress: 1 });
    expect(a.tone).toBe('great');
    expect(a.suggestCounsellor).toBe(false);
    expect(a.actions).toContain('gratitude');
  });

  it('never more than 4 actions and no duplicates', () => {
    for (const mood of [1, 2, 3, 4, 5] as const)
      for (const stress of [1, 2, 3, 4, 5] as const)
        for (const sleep of ['poor', 'okay', 'good'] as const) {
          const { actions } = assessCheckIn({ mood, sleep, stress });
          expect(actions.length).toBeGreaterThan(0);
          expect(actions.length).toBeLessThanOrEqual(4);
          expect(new Set(actions).size).toBe(actions.length);
        }
  });
});

describe('streak', () => {
  it('previousDay crosses month and year boundaries', () => {
    expect(previousDay('2026-03-01')).toBe('2026-02-28');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
  });
  it('counts consecutive days ending today', () => {
    expect(currentStreak(['2026-12-05', '2026-12-06', '2026-12-07'], '2026-12-07')).toBe(3);
  });
  it('keeps yesterday’s streak alive before today’s check-in', () => {
    expect(currentStreak(['2026-12-05', '2026-12-06'], '2026-12-07')).toBe(2);
  });
  it('breaks on a gap', () => {
    expect(currentStreak(['2026-12-03', '2026-12-05', '2026-12-07'], '2026-12-07')).toBe(1);
    expect(currentStreak([], '2026-12-07')).toBe(0);
  });
});

describe('latestPerDay', () => {
  it('keeps the last check-in of each day', () => {
    const mk = (id: string, day: string, t: number, mood: 1 | 2 | 3 | 4 | 5): CheckIn => ({
      id,
      day,
      createdAt: t,
      mood,
      sleep: 'okay',
      stress: 2,
    });
    const m = latestPerDay([mk('b', '2026-12-07', 20, 4), mk('a', '2026-12-07', 10, 2)]);
    expect(m.get('2026-12-07')?.id).toBe('b');
  });
});
