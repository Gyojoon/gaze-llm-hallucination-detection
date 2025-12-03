import { QuestionnaireResponse } from '../types';

const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:8002';

export async function submitQuestionnaire(sessionId: number, resp: QuestionnaireResponse) {
  const payload = {
    session_id: sessionId,
    trial_id: resp.trialId,
    q1_contains_errors: resp.q1ContainsErrors,
    q2_confidence: resp.q2Confidence,
    q3_extent: resp.q3Extent,
    started_at_ms: resp.startedAt,
    finished_reading_at_ms: resp.finishedReadingAt,
    submitted_at_ms: resp.submittedAt,
  };

  const res = await fetch(`${BASE_URL}/api/experiment/questionnaire`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to submit questionnaire: ${res.status} ${text}`);
  }
  return res.json();
}
