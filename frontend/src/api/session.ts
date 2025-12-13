const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:8002';

export async function createSession(participantId?: string, metadata?: Record<string, unknown>) {
  const payload = {
    participant_id: participantId,
    session_metadata: metadata ?? {},
  };
  const res = await fetch(`${BASE_URL}/api/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create session: ${res.status} ${text}`);
  }
  return res.json();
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
