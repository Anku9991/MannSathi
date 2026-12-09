/** Talks to the companion server. Never throws: every failure becomes a calm, typed outcome. */
import type { CompanionRequest, CompanionResponse } from './protocol';

export type CompanionError = 'offline' | 'busy' | 'limit' | 'server';
export type CompanionOutcome = CompanionResponse | { kind: 'error'; error: CompanionError; retryAfter?: number };

const TIMEOUT_MS = 45_000;

function parseResponse(data: unknown): CompanionResponse | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d.kind === 'reply' && typeof d.text === 'string' && d.text.trim()) return { kind: 'reply', text: d.text.trim() };
  if (d.kind === 'crisis') return { kind: 'crisis' };
  if (d.kind === 'declined') return { kind: 'declined' };
  return null;
}

export async function askCompanion(
  baseUrl: string,
  request: CompanionRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<CompanionOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${baseUrl}/v1/companion/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
      // No cookies or credentials of any kind.
      credentials: 'omit',
    });
    if (res.status === 429) {
      const retry = Number(res.headers.get('Retry-After'));
      return { kind: 'error', error: 'limit', ...(Number.isFinite(retry) && retry > 0 ? { retryAfter: retry } : {}) };
    }
    if (res.status === 502 || res.status === 503) return { kind: 'error', error: 'busy' };
    if (!res.ok) return { kind: 'error', error: 'server' };
    const parsed = parseResponse(await res.json().catch(() => null));
    return parsed ?? { kind: 'error', error: 'server' };
  } catch {
    // Network down, DNS failure, timeout or CORS: all look the same to the person.
    return { kind: 'error', error: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
