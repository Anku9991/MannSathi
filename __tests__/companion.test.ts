/**
 * AI companion (Phase 6): what is sent, what is never sent, and how every outcome is handled.
 */
import { COMPANION_LIMITS, trimConversation, type CompanionTurn } from '@/companion/protocol';
import { askCompanion } from '@/companion/client';
import { buildCheckinSummary } from '@/companion/summary';
import { COMPANION_SYSTEM_PROMPT, companionContextNote } from '@/content/companionPrompt';
import type { CheckIn } from '@/logic/mood';
import { BadRequest, RateLimiter, handleChat, parseRequest, type CallModel } from '../server/src/companion';

jest.mock('@/storage/db', () => ({
  putRecord: jest.fn(),
  listRecords: jest.fn(async () => []),
  deleteRecord: jest.fn(),
}));
jest.mock('@/utils/reminders', () => ({ cancelAllNotifications: jest.fn() }));
jest.mock('@/storage/voiceNotes', () => ({ deleteVoiceNote: jest.fn() }));
jest.mock('@/storage/secureJsonStorage', () => ({
  secureJsonStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined },
}));

const user = (text: string): CompanionTurn => ({ role: 'user', text });
const bot = (text: string): CompanionTurn => ({ role: 'assistant', text });

describe('trimConversation', () => {
  it('keeps only recent turns, starting with the person', () => {
    const turns = Array.from({ length: 20 }, (_, i) => (i % 2 ? bot(`b${i}`) : user(`u${i}`)));
    const out = trimConversation(turns);
    expect(out.length).toBeLessThanOrEqual(COMPANION_LIMITS.maxTurns);
    expect(out[0]!.role).toBe('user');
    expect(out[out.length - 1]!.text).toBe('b19');
  });

  it('cuts long messages and the total size', () => {
    const long = 'a'.repeat(5000);
    const out = trimConversation([user(long), bot(long), user(long), bot(long), user(long)]);
    expect(out.every((t) => t.text.length <= COMPANION_LIMITS.maxChars)).toBe(true);
    expect(out.reduce((n, t) => n + t.text.length, 0)).toBeLessThanOrEqual(COMPANION_LIMITS.maxTotalChars);
    expect(out[0]!.role).toBe('user');
  });

  it('drops empty messages', () => {
    expect(trimConversation([user('  '), user('hi')])).toEqual([user('hi')]);
  });
});

describe('server: parseRequest', () => {
  it('accepts a normal request and drops unknown fields', () => {
    const req = parseRequest({ lang: 'hi', messages: [{ role: 'user', text: 'hello', extra: 1 }], name: 'Asha' });
    expect(req).toEqual({ lang: 'hi', messages: [user('hello')] });
  });

  it('rejects bad shapes', () => {
    expect(() => parseRequest(null)).toThrow(BadRequest);
    expect(() => parseRequest({ messages: [] })).toThrow(BadRequest);
    expect(() => parseRequest({ messages: [{ role: 'system', text: 'x' }] })).toThrow(BadRequest);
    expect(() => parseRequest({ messages: [user('hi'), bot('ok')] })).toThrow(BadRequest);
  });

  it('keeps only valid summary numbers', () => {
    const req = parseRequest({
      messages: [user('hi')],
      summary: { days: 4, avgMood: 2.5, avgStress: 9, todayMood: 3, typicalSleep: 'awful', note: 'secret' },
    });
    expect(req.summary).toEqual({ days: 4, avgMood: 2.5, todayMood: 3 });
  });
});

describe('server: handleChat', () => {
  const reply: CallModel = jest.fn(async () => ({ stopReason: 'end_turn', text: '  That sounds tiring.  ' }));

  it('asks the model with the reviewed instructions and returns its reply', async () => {
    const call = jest.fn(reply);
    const out = await handleChat({ lang: 'en', messages: [user('Work was hard today')] }, call);
    expect(out).toEqual({ kind: 'reply', text: 'That sounds tiring.' });
    const arg = call.mock.calls[0]![0];
    expect(arg.system.stable).toBe(COMPANION_SYSTEM_PROMPT);
    expect(arg.messages).toEqual([{ role: 'user', content: 'Work was hard today' }]);
  });

  it.each(['I want to die', 'mujhe mar jaana hai', 'मैं आत्महत्या करना चाहता हूँ'])(
    'never sends crisis messages to the model: %s',
    async (text) => {
      const call = jest.fn(reply);
      expect(await handleChat({ messages: [user(text)] }, call)).toEqual({ kind: 'crisis' });
      expect(call).not.toHaveBeenCalled();
    },
  );

  it('turns a refusal or empty answer into "declined"', async () => {
    expect(await handleChat({ messages: [user('hi')] }, async () => ({ stopReason: 'refusal', text: 'x' }))).toEqual({
      kind: 'declined',
    });
    expect(await handleChat({ messages: [user('hi')] }, async () => ({ stopReason: 'end_turn', text: ' ' }))).toEqual({
      kind: 'declined',
    });
  });

  it('adds the shared summary to the short context note only', async () => {
    const call = jest.fn(reply);
    await handleChat({ lang: 'hi', messages: [user('hi')], summary: { days: 3, avgMood: 2 } }, call);
    const { context } = call.mock.calls[0]![0].system;
    expect(context).toContain('Hindi');
    expect(context).toContain('average mood 2.0/5');
    expect(companionContextNote('en')).not.toContain('check-in');
  });

  it('keeps the safety rules in the instructions', () => {
    expect(COMPANION_SYSTEM_PROMPT).toContain('14416');
    expect(COMPANION_SYSTEM_PROMPT).toContain('112');
    expect(COMPANION_SYSTEM_PROMPT).toMatch(/not a counsellor/);
  });
});

describe('server: RateLimiter', () => {
  it('limits each client within a window', () => {
    const rl = new RateLimiter(2, 60_000, 100);
    const t = Date.UTC(2026, 0, 1, 10);
    expect(rl.take('a', t)).toBeNull();
    expect(rl.take('a', t + 1)).toBeNull();
    expect(rl.take('a', t + 2)).toBeGreaterThan(0);
    expect(rl.take('b', t + 2)).toBeNull();
    expect(rl.take('a', t + 60_001)).toBeNull();
  });

  it('has a daily ceiling that resets at UTC midnight', () => {
    const rl = new RateLimiter(100, 60_000, 2);
    const t = Date.UTC(2026, 0, 1, 23, 59);
    rl.take('a', t);
    rl.take('b', t);
    expect(rl.take('c', t)).toBe(60);
    expect(rl.take('c', t + 60_000)).toBeNull();
  });
});

describe('app: askCompanion', () => {
  const res = (status: number, body: unknown, headers: Record<string, string> = {}) =>
    ({
      status,
      ok: status >= 200 && status < 300,
      headers: { get: (k: string) => headers[k] ?? null },
      json: async () => body,
    }) as unknown as Response;
  const req = { lang: 'en' as const, messages: [user('hi')] };

  it('posts only the request and reads replies', async () => {
    const f = jest.fn(async () => res(200, { kind: 'reply', text: 'Hello' }));
    expect(await askCompanion('https://c.example', req, f as unknown as typeof fetch)).toEqual({
      kind: 'reply',
      text: 'Hello',
    });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://c.example/v1/companion/chat');
    expect(JSON.parse(init.body as string)).toEqual(req);
    expect(init.credentials).toBe('omit');
  });

  it.each([
    [res(429, {}, { 'Retry-After': '120' }), { kind: 'error', error: 'limit', retryAfter: 120 }],
    [res(503, {}), { kind: 'error', error: 'busy' }],
    [res(500, {}), { kind: 'error', error: 'server' }],
    [res(200, { kind: 'weird' }), { kind: 'error', error: 'server' }],
    [res(200, { kind: 'crisis' }), { kind: 'crisis' }],
  ])('maps responses (%#)', async (r, expected) => {
    expect(await askCompanion('https://c.example', req, (async () => r) as unknown as typeof fetch)).toEqual(expected);
  });

  it('treats network failure as offline', async () => {
    const f = async () => {
      throw new TypeError('Network request failed');
    };
    expect(await askCompanion('https://c.example', req, f as unknown as typeof fetch)).toEqual({
      kind: 'error',
      error: 'offline',
    });
  });
});

describe('app: check-in summary', () => {
  const c = (day: string, mood: 1 | 2 | 3 | 4 | 5, stress: 1 | 2 | 3 | 4 | 5): CheckIn => ({
    id: day,
    createdAt: Date.parse(`${day}T12:00:00`),
    day,
    mood,
    stress,
    sleep: 'poor',
    note: 'private note',
  });

  it('has numbers only, never notes', () => {
    const s = buildCheckinSummary([c('2026-03-08', 2, 4), c('2026-03-10', 3, 3), c('2026-01-01', 5, 1)], '2026-03-10');
    expect(s).toEqual({ days: 2, avgMood: 2.5, avgStress: 3.5, typicalSleep: 'poor', todayMood: 3, todayStress: 3 });
    expect(JSON.stringify(s)).not.toContain('private');
  });

  it('is empty without recent check-ins', () => {
    expect(buildCheckinSummary([], '2026-03-10')).toBeUndefined();
  });
});

describe('app: chat store', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  const load = () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useCompanion, conversationFor } = require('@/store/companion') as typeof import('@/store/companion');
    useCompanion.getState().clear();
    return { useCompanion, conversationFor };
  };

  it('keeps crisis messages on the phone and shows helplines', async () => {
    const { useCompanion } = load();
    await useCompanion.getState().send('I want to kill myself', 'https://c.example');
    expect(fetchMock).not.toHaveBeenCalled();
    const kinds = useCompanion.getState().items.map((i) => i.kind);
    expect(kinds).toEqual(['user', 'safety']);
  });

  it('sends ordinary messages and shows the reply; crisis lines never join the history', async () => {
    const { useCompanion, conversationFor } = load();
    await useCompanion.getState().send('I want to die', 'https://c.example');
    fetchMock.mockResolvedValueOnce({
      status: 200,
      ok: true,
      headers: { get: () => null },
      json: async () => ({ kind: 'reply', text: 'I hear you.' }),
    });
    await useCompanion.getState().send('Exams are stressing me', 'https://c.example');
    const body = JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.messages).toEqual([user('Exams are stressing me')]);
    expect(body.summary).toBeUndefined(); // sharing is off by default
    expect(conversationFor(useCompanion.getState().items)).toEqual([
      user('Exams are stressing me'),
      bot('I hear you.'),
    ]);
  });

  it('shows an error and retries the same message', async () => {
    const { useCompanion } = load();
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await useCompanion.getState().send('hello', 'https://c.example');
    expect(useCompanion.getState().error).toBe('offline');
    fetchMock.mockResolvedValueOnce({
      status: 200,
      ok: true,
      headers: { get: () => null },
      json: async () => ({ kind: 'reply', text: 'Hi!' }),
    });
    await useCompanion.getState().retry('https://c.example');
    expect(useCompanion.getState().error).toBeNull();
    expect(useCompanion.getState().items.map((i) => i.kind)).toEqual(['user', 'assistant']);
  });

  it('forgets everything on clear, and ignores a reply that arrives after', async () => {
    const { useCompanion } = load();
    let resolve!: (v: unknown) => void;
    fetchMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const pending = useCompanion.getState().send('hello', 'https://c.example');
    useCompanion.getState().clear();
    resolve({
      status: 200,
      ok: true,
      headers: { get: () => null },
      json: async () => ({ kind: 'reply', text: 'late' }),
    });
    await pending;
    expect(useCompanion.getState().items).toEqual([]);
  });
});
