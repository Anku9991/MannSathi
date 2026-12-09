/**
 * Builds the "Export my data" file: everything the person has told the app, in plain,
 * readable JSON. Pure function so it can be unit-tested; writing and sharing the file
 * happens in storage/exportFile.ts.
 */
import type { CheckIn } from './mood';

export const EXPORT_FORMAT_VERSION = 1;

export interface ExportInput {
  checkins: CheckIn[];
  calm: { createdAt: number; day: string; kind: 'breathing' | 'sounds'; seconds: number }[];
  settings: {
    name: string;
    language: string;
    theme: string;
    reminder: { enabled: boolean; hour: number; minute: number };
    healthSource: string;
  };
  appVersion: string;
  now: number;
}

export interface ExportFile {
  app: 'MannSaathi';
  formatVersion: number;
  appVersion: string;
  exportedAt: string;
  notice: string;
  settings: ExportInput['settings'];
  checkins: {
    date: string;
    time: string;
    mood: number;
    moodWord: string;
    sleep: string;
    stress: number;
    note?: string;
    hasVoiceNote?: boolean;
  }[];
  calmSessions: { date: string; kind: string; minutes: number }[];
  totals: { checkins: number; calmMinutes: number };
}

const MOOD_WORDS = ['', 'very low', 'low', 'okay', 'good', 'great'];
const iso = (t: number) => new Date(t).toISOString();

export function buildExport(input: ExportInput): ExportFile {
  const checkins = [...input.checkins]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((c) => ({
      date: c.day,
      time: iso(c.createdAt),
      mood: c.mood,
      moodWord: MOOD_WORDS[c.mood] ?? '',
      sleep: c.sleep,
      stress: c.stress,
      ...(c.note ? { note: c.note } : {}),
      ...(c.voiceNoteId ? { hasVoiceNote: true } : {}),
    }));
  const calmSessions = [...input.calm]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((s) => ({ date: s.day, kind: s.kind, minutes: Math.round((s.seconds / 60) * 10) / 10 }));
  return {
    app: 'MannSaathi',
    formatVersion: EXPORT_FORMAT_VERSION,
    appVersion: input.appVersion,
    exportedAt: iso(input.now),
    notice:
      'This file is NOT encrypted. It contains your private check-ins and notes. Voice notes are not included. Keep it somewhere safe.',
    settings: input.settings,
    checkins,
    calmSessions,
    totals: {
      checkins: checkins.length,
      calmMinutes: Math.round(input.calm.reduce((s, c) => s + c.seconds, 0) / 60),
    },
  };
}

export const exportFileName = (now: number) => {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `mannsaathi-export-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
};
