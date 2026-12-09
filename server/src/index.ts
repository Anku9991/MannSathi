/**
 * MannSaathi companion server.
 *
 *   POST /v1/companion/chat   body: CompanionRequest  →  CompanionResponse
 *   GET  /health              → { ok: true }
 *
 * The AI key lives only here (ANTHROPIC_API_KEY). The app holds no secret, just this server's URL.
 * Logs contain status codes and timings only, never what anyone wrote.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { BadRequest, RateLimiter, handleChat, type CallModel } from './companion.ts';

const env = process.env;
const PORT = Number(env.PORT ?? 8787);
const MODEL = env.COMPANION_MODEL ?? 'claude-opus-5-5';
const EFFORT = (env.COMPANION_EFFORT ?? 'low') as 'low' | 'medium' | 'high';
const ALLOWED_ORIGINS = (env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const TRUST_PROXY = env.TRUST_PROXY === '1';
const MAX_BODY_BYTES = 32 * 1024;
/** Preview mode: canned replies, no AI provider and no key needed. For trying the app's chat screen. */
const DEMO = env.COMPANION_DEMO === '1' || process.argv.includes('--demo');

const limiter = new RateLimiter(
  Number(env.RATE_PER_CLIENT ?? 30),
  Number(env.RATE_WINDOW_MINUTES ?? 15) * 60_000,
  Number(env.DAILY_LIMIT ?? 2000),
);

if (DEMO) console.warn('[companion] preview mode: canned preview replies, the AI is not used.');
else if (!env.ANTHROPIC_API_KEY) console.warn('[companion] ANTHROPIC_API_KEY is not set: chat requests will fail.');
if (ALLOWED_ORIGINS.length === 0) {
  console.warn('[companion] ALLOWED_ORIGINS is not set: any website may call this server. Set it to your web app URL.');
}

const client = new Anthropic({ maxRetries: 2, timeout: 45_000 });

const demoModel: CallModel = async ({ messages }) => {
  await new Promise((r) => setTimeout(r, 700));
  const last = messages[messages.length - 1]?.content ?? '';
  const hindi = /[\u0900-\u097F]/.test(last);
  return {
    stopReason: 'end_turn',
    text: hindi
      ? '(डेमो जवाब) आपने जो लिखा, उसे सुनकर अच्छा लगा कि आपने बताया। अभी सबसे ज़्यादा क्या भारी लग रहा है?'
      : '(Demo reply) Thank you for sharing that with me. What feels heaviest about it right now?',
  };
};

const callModel: CallModel = async ({ system, messages }) => {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // Chat replies are short and everyday; low effort keeps them quick.
    output_config: { effort: EFFORT },
    // If the model declines for policy reasons, the API retries on a suitable fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [
      // The long, unchanging instructions are cached; the short per-request note comes after.
      { type: 'text', text: system.stable, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: system.context },
    ],
    messages,
  });
  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
  return { stopReason: response.stop_reason, text };
};

function corsHeaders(req: IncomingMessage): Record<string, string> {
  const origin = req.headers.origin;
  if (!origin) return {}; // phone app: no browser, no CORS
  const allowed = ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(origin);
  if (!allowed) return {};
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.length === 0 ? '*' : origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function send(res: ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extra,
  });
  res.end(JSON.stringify(body));
}

function clientKey(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (TRUST_PROXY && typeof fwd === 'string' && fwd) return fwd.split(',')[0]!.trim();
  return req.socket.remoteAddress ?? 'unknown';
}

class TooLarge extends Error {}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) {
        // Stop collecting, let the rest drain, and answer 413.
        req.removeAllListeners('data');
        req.resume();
        reject(new TooLarge());
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const started = Date.now();
  const cors = corsHeaders(req);
  const url = (req.url ?? '/').split('?')[0];
  let status = 500;
  try {
    if (req.method === 'OPTIONS') {
      status = 204;
      res.writeHead(204, cors);
      res.end();
      return;
    }
    if (req.method === 'GET' && url === '/health') {
      status = 200;
      return send(res, 200, { ok: true }, cors);
    }
    if (req.method !== 'POST' || url !== '/v1/companion/chat') {
      status = 404;
      return send(res, 404, { error: 'not_found' }, cors);
    }
    if (req.headers.origin && !cors['Access-Control-Allow-Origin']) {
      status = 403;
      return send(res, 403, { error: 'origin_not_allowed' });
    }
    const wait = limiter.take(clientKey(req));
    if (wait !== null) {
      status = 429;
      return send(res, 429, { error: 'rate_limited', retryAfter: wait }, { ...cors, 'Retry-After': String(wait) });
    }
    let body: unknown;
    try {
      body = JSON.parse(await readBody(req));
    } catch (e) {
      throw e instanceof TooLarge ? e : new BadRequest('invalid json');
    }
    const result = await handleChat(body, DEMO ? demoModel : callModel);
    status = 200;
    send(res, 200, result, cors);
  } catch (e) {
    if (e instanceof TooLarge) {
      status = 413;
      send(res, 413, { error: 'too_large' }, { ...cors, Connection: 'close' });
    } else if (e instanceof BadRequest) {
      status = 400;
      send(res, 400, { error: 'bad_request', detail: e.message }, cors);
    } else if (e instanceof Anthropic.RateLimitError) {
      status = 503;
      send(res, 503, { error: 'busy' }, { ...cors, 'Retry-After': '30' });
    } else if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.InternalServerError) {
      status = 502;
      send(res, 502, { error: 'upstream_unavailable' }, cors);
    } else if (e instanceof Anthropic.APIError) {
      status = 502;
      console.error(`[companion] AI provider error ${e.status ?? ''} ${e.name}`);
      send(res, 502, { error: 'upstream_error' }, cors);
    } else {
      status = 500;
      console.error('[companion] unexpected error', e instanceof Error ? e.name : typeof e);
      send(res, 500, { error: 'server_error' }, cors);
    }
  } finally {
    // Status and timing only: never the conversation.
    console.log(`${req.method} ${url} ${status} ${Date.now() - started}ms`);
  }
});

server.listen(PORT, () =>
  console.log(`[companion] listening on :${PORT} (${DEMO ? 'demo replies' : `model ${MODEL}, effort ${EFFORT}`})`),
);
