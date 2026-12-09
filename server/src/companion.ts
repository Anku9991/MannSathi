/**
 * The companion's request handling, kept free of networking so it can be tested.
 *
 * Order for every chat request:
 *   1. Validate and trim what the app sent (nothing else is accepted).
 *   2. Safety check on the person's messages. Words about self-harm or suicide → reply
 *      { kind: 'crisis' } without asking the AI; the app then shows Tele-MANAS 14416 and 112.
 *   3. Ask the AI with the reviewed instructions from src/content/companionPrompt.ts.
 *   4. If the AI declines, reply { kind: 'declined' }; the app shows a gentle fixed message.
 *
 * Nothing the person writes is logged or stored.
 */
import {
  COMPANION_LIMITS,
  trimConversation,
  type CheckinSummary,
  type CompanionRequest,
  type CompanionResponse,
  type CompanionTurn,
} from '../../src/companion/protocol.ts';
import { COMPANION_SYSTEM_PROMPT, companionContextNote } from '../../src/content/companionPrompt.ts';
import { checkNoteSafety } from '../../src/logic/safety.ts';

/** What the handler needs from the AI provider. index.ts passes the real one; tests pass a fake. */
export interface ModelCall {
  system: { stable: string; context: string };
  messages: { role: 'user' | 'assistant'; content: string }[];
}
export interface ModelResult {
  stopReason: string | null;
  text: string;
}
export type CallModel = (call: ModelCall) => Promise<ModelResult>;

export class BadRequest extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined;

/** Turns untrusted JSON into a CompanionRequest, or throws BadRequest. Unknown fields are dropped. */
export function parseRequest(body: unknown): CompanionRequest {
  if (!isObj(body)) throw new BadRequest('body must be an object');
  const lang = body.lang === 'hi' ? 'hi' : 'en';
  if (!Array.isArray(body.messages) || body.messages.length === 0) throw new BadRequest('messages required');
  if (body.messages.length > 100) throw new BadRequest('too many messages');
  const turns: CompanionTurn[] = body.messages.map((m) => {
    if (!isObj(m) || (m.role !== 'user' && m.role !== 'assistant') || typeof m.text !== 'string') {
      throw new BadRequest('bad message');
    }
    return { role: m.role, text: m.text };
  });
  const messages = trimConversation(turns);
  if (messages.length === 0 || messages[messages.length - 1]!.role !== 'user') {
    throw new BadRequest('last message must be from the person');
  }
  let summary: CheckinSummary | undefined;
  if (isObj(body.summary)) {
    const s = body.summary;
    const days = num(s.days, 0, 7);
    if (days !== undefined) {
      summary = { days: Math.round(days) };
      const avgMood = num(s.avgMood, 1, 5);
      const avgStress = num(s.avgStress, 1, 5);
      const todayMood = num(s.todayMood, 1, 5);
      const todayStress = num(s.todayStress, 1, 5);
      if (avgMood !== undefined) summary.avgMood = avgMood;
      if (avgStress !== undefined) summary.avgStress = avgStress;
      if (todayMood !== undefined) summary.todayMood = Math.round(todayMood);
      if (todayStress !== undefined) summary.todayStress = Math.round(todayStress);
      if (s.typicalSleep === 'poor' || s.typicalSleep === 'okay' || s.typicalSleep === 'good') {
        summary.typicalSleep = s.typicalSleep;
      }
    }
  }
  return summary ? { lang, messages, summary } : { lang, messages };
}

export async function handleChat(body: unknown, callModel: CallModel): Promise<CompanionResponse> {
  const req = parseRequest(body);
  // The app already stops such messages before sending; this is the second line of defence.
  // Only the newest message is checked so a conversation can carry on after help was shown.
  if (checkNoteSafety(req.messages[req.messages.length - 1]!.text).concern) return { kind: 'crisis' };

  const result = await callModel({
    system: { stable: COMPANION_SYSTEM_PROMPT, context: companionContextNote(req.lang, req.summary) },
    messages: req.messages.map((m) => ({ role: m.role, content: m.text })),
  });
  const text = result.text.trim();
  if (result.stopReason === 'refusal' || !text) return { kind: 'declined' };
  return { kind: 'reply', text: text.slice(0, COMPANION_LIMITS.maxChars * 3) };
}

/**
 * Simple in-memory limits, enough for one small server. Per client: `perClient` requests in each
 * `windowMs`. Overall: `perDay` requests per UTC day (a cost ceiling).
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  private day = '';
  private dayCount = 0;
  private readonly perClient: number;
  private readonly windowMs: number;
  private readonly perDay: number;
  constructor(perClient: number, windowMs: number, perDay: number) {
    this.perClient = perClient;
    this.windowMs = windowMs;
    this.perDay = perDay;
  }

  /** Returns null when allowed, or seconds to wait. */
  take(client: string, now = Date.now()): number | null {
    const today = new Date(now).toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.dayCount = 0;
    }
    if (this.dayCount >= this.perDay) {
      const midnight = Date.parse(`${today}T00:00:00Z`) + 86_400_000;
      return Math.ceil((midnight - now) / 1000);
    }
    const recent = (this.hits.get(client) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.perClient) {
      this.hits.set(client, recent);
      return Math.ceil((recent[0]! + this.windowMs - now) / 1000);
    }
    recent.push(now);
    this.hits.set(client, recent);
    this.dayCount += 1;
    if (this.hits.size > 10_000) this.prune(now);
    return null;
  }

  private prune(now: number) {
    for (const [k, v] of this.hits) if (!v.some((t) => now - t < this.windowMs)) this.hits.delete(k);
  }
}
