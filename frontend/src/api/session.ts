import { debug } from '../lib/logger';
const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:8002';

debug('[session.ts] BASE_URL configured as:', BASE_URL);

export async function createSession(participantId?: string, metadata?: Record<string, unknown>) {
  const payload = {
    participant_id: participantId,
    session_metadata: metadata ?? {},
  };
  
  const url = `${BASE_URL}/api/sessions`;
  debug('[createSession] Calling:', url, 'with payload:', payload);
  
  try {
    const res = await fetch(url, {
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
