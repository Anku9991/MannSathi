/**
 * What the app and the companion server send each other. Shared by both sides, so this file must
 * stay free of imports and app-only code (the server runs it directly with Node).
 *
 * Privacy: the app only ever sends what is listed here. No name, no notes, no voice, no device
 * or account id. The server keeps nothing after it replies.
 */

export type CompanionLanguage = 'en' | 'hi';

export interface CompanionTurn {
  role: 'user' | 'assistant';
  text: string;
}

/** Optional, only when the person turns on "Share my check-in summary". Numbers only, no notes. */
export interface CheckinSummary {
  /** How many of the last 7 days have a check-in. */
  days: number;
  /** 1 (very low) … 5 (great), averaged over those days. */
  avgMood?: number;
  /** 1 (calm) … 5 (very stressed), averaged. */
  avgStress?: number;
  todayMood?: number;
  todayStress?: number;
  /** Most common sleep answer over those days. */
  typicalSleep?: 'poor' | 'okay' | 'good';
}

export interface CompanionRequest {
  lang: CompanionLanguage;
  messages: CompanionTurn[];
  summary?: CheckinSummary;
}

export type CompanionResponse =
  /** A normal reply. */
  | { kind: 'reply'; text: string }
  /** Words about self-harm or suicide: the server did not ask the AI; the app shows helplines. */
  | { kind: 'crisis' }
  /** The AI could not answer this one; the app shows a gentle fixed message. */
  | { kind: 'declined' };

export const COMPANION_LIMITS = {
  /** Only the most recent turns are sent. */
  maxTurns: 12,
  /** Characters per message. */
  maxChars: 1000,
  /** Characters across the whole request. */
  maxTotalChars: 8000,
} as const;

/** Cuts a conversation down to what the server accepts: last turns, starting with the person. */
export function trimConversation(turns: CompanionTurn[]): CompanionTurn[] {
  const recent = turns
    .filter((t) => t.text.trim().length > 0)
    .slice(-COMPANION_LIMITS.maxTurns)
    .map((t) => ({ role: t.role, text: t.text.trim().slice(0, COMPANION_LIMITS.maxChars) }));
  while (recent.length && recent[0]!.role !== 'user') recent.shift();
  let total = recent.reduce((n, t) => n + t.text.length, 0);
  while (recent.length > 1 && total > COMPANION_LIMITS.maxTotalChars) {
    total -= recent.shift()!.text.length;
    while (recent.length && recent[0]!.role !== 'user') total -= recent.shift()!.text.length;
  }
  return recent;
}
