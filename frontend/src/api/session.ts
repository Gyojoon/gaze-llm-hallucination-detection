import { debug } from '../lib/logger';
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8002';

debug('[session.ts] BASE_URL configured as:', BASE_URL);

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  opts?: { retries?: number; baseDelayMs?: number; timeoutMs?: number }
) {
  const retries = opts?.retries ?? 5;
  const baseDelayMs = opts?.baseDelayMs ?? 750;
  const timeoutMs = opts?.timeoutMs ?? 20000;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      return res;
    } catch (error) {
      const isLast = attempt === retries;
      debug('[fetchWithRetry] attempt failed', { url, attempt, retries, error });
      if (isLast) throw error;

      const delay = Math.round(baseDelayMs * Math.pow(1.6, attempt));
      await new Promise((resolve) => setTimeout(resolve, delay));
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  // Unreachable, but keeps TS happy
  throw new Error('fetchWithRetry exhausted unexpectedly');
}

export async function createSession(participantId?: string, metadata?: Record<string, unknown>) {
  const payload = {
    participant_id: participantId,
    session_metadata: metadata ?? {},
  };

  const url = `${BASE_URL}/api/sessions`;
  debug('[createSession] Calling:', url, 'with payload:', payload);

  try {
    const res = await fetchWithRetry(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    debug('[createSession] Response status:', res.status);

    if (!res.ok) {
      const text = await res.text();
      console.error('[createSession] Error response:', text);
      throw new Error(`Failed to create session: ${res.status} ${text}`);
    }

    const data = await res.json();
    debug('[createSession] Success:', data);
    return data;
  } catch (error) {
    console.error('[createSession] Network error:', error);
    throw error;
  }
}

export async function endSession(sessionId: number, notes?: string) {
  const payload = notes ? { notes } : {};
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/end`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to end session: ${res.status} ${text}`);
  }
  return res.json();
}
