import { buildExport, exportFileName } from '@/logic/exportData';
import type { CheckIn } from '@/logic/mood';

const c = (over: Partial<CheckIn>): CheckIn => ({
  id: 'x',
  createdAt: Date.UTC(2026, 11, 7, 10),
  day: '2026-12-07',
  mood: 3,
  sleep: 'okay',
  stress: 2,
  ...over,
});

describe('export file', () => {
  const file = buildExport({
    checkins: [
      c({ id: 'b', createdAt: Date.UTC(2026, 11, 8, 9), day: '2026-12-08', mood: 2, note: 'tired', voiceNoteId: 'v1' }),
      c({ id: 'a' }),
    ],
    calm: [{ createdAt: 1, day: '2026-12-07', kind: 'breathing', seconds: 150 }],
    settings: {
      name: 'Asha',
      language: 'hi',
      theme: 'system',
      reminder: { enabled: true, hour: 20, minute: 30 },
      healthSource: 'demo',
    },
    appVersion: '1.0.0',
    now: Date.UTC(2026, 11, 8, 12),
  });

  it('contains every check-in in order, with notes, but no internal ids or audio', () => {
    expect(file.checkins.map((x) => x.date)).toEqual(['2026-12-07', '2026-12-08']);
    expect(file.checkins[1]).toMatchObject({ mood: 2, moodWord: 'low', note: 'tired', hasVoiceNote: true });
    const text = JSON.stringify(file);
    expect(text).not.toContain('"id"');
    expect(text).not.toContain('v1');
  });

  it('includes calm minutes, totals and a clear "not encrypted" notice', () => {
    expect(file.calmSessions).toEqual([{ date: '2026-12-07', kind: 'breathing', minutes: 2.5 }]);
    expect(file.totals).toEqual({ checkins: 2, calmMinutes: 3 });
    expect(file.notice).toMatch(/NOT encrypted/);
    expect(file.formatVersion).toBe(1);
  });

  it('names the file by date', () => {
    expect(exportFileName(new Date(2026, 0, 5, 9).getTime())).toBe('mannsaathi-export-2026-01-05.json');
  });
});
