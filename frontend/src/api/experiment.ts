import { QuestionnaireResponse } from '../types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8002';

interface GazePoint {
  x: number;
  y: number;
  timestamp: number;
  left_validity: boolean;
  right_validity: boolean;
  target_id?: string;
}

// Store gaze points in memory for the whole trial (reading + in-trial questionnaire).
let gazeBuffer: GazePoint[] = [];

/**
 * Start buffering gaze points for the current trial
 * Call this when the trial starts (text appears)
 */
export function startGazeBuffering() {
  gazeBuffer = [];
}

/**
 * Get the current gaze buffer and clear it
 */
export function getAndClearGazeBuffer() {
  const buffer = [...gazeBuffer];
  gazeBuffer = [];
  return buffer;
}

/**
 * Get a snapshot of the current gaze buffer without clearing it.
 * Useful when we want to submit reading-period data at "Done Reading"
 * but keep collecting through the in-trial questionnaire.
 */
export function peekGazeBuffer() {
  return [...gazeBuffer];
}

/**
 * Add a gaze point to the current trial buffer
 * Called from the gaze websocket/mock gaze hook
 * Routes to appropriate buffer based on tracking state
 */
export function recordGazePoint(x: number, y: number, timestamp: number, targetId?: string) {
  const point: GazePoint = {
    x,
    y,
    timestamp,
    left_validity: true,
    right_validity: true
  };

  if (targetId) {
    point.target_id = targetId;
  }

  // Single combined buffer for the whole trial.
  if (gazeBuffer.length < 20000) {
    gazeBuffer.push(point);
  }
}

export async function submitQuestionnaire(
  sessionId: number,
  resp: QuestionnaireResponse,
  trialGazePoints?: GazePoint[]
) {
  if (trialGazePoints && trialGazePoints.length > 0) {
    console.log('first gaze point being sent:', trialGazePoints[0]);
  }

  // Backend expects RawGazePointSchema.timestamp in microseconds.
  // Convert ms -> µs, but avoid double-converting if already in µs.
  const toMicros = (ts: number) => (ts > 1e14 ? ts : ts * 1000);
  const trialGazePointsMicros = trialGazePoints
    ? trialGazePoints.map(p => ({
        ...p,
        timestamp: toMicros(p.timestamp),
      }))
    : undefined;

  const payload = {
    session_id: sessionId,
    trial_id: resp.trialId,
    q1_hallucinated: resp.q1_hallucinated,
    q1_hallucinated_asked: resp.q1_hallucinated_asked,
    trial_block: resp.trial_block,
    q2_mental_demand: resp.q2_mental_demand,
    started_at_ms: resp.startedAt,
    finished_reading_at_ms: resp.finishedReadingAt,
    submitted_at_ms: resp.submittedAt,
    trial_gaze_points: trialGazePointsMicros,
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_PII_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  try {
    const res = await fetch(`${BASE_URL}/api/experiment/questionnaire`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('Questionnaire submission response:', text);
      throw new Error(`Failed to submit questionnaire: ${res.status} ${text}`);
    }
    return res.json();
  } catch (error) {
    console.error('Questionnaire submission error:', error);
    throw error;
  }
}

export async function submitTrialComplete(
  sessionId: number,
  trialId: string,
  startedAtMs: number,
  submittedAtMs: number,
  trialGazePoints: GazePoint[]
) {
  // Backend expects RawGazePointSchema.timestamp in microseconds.
  // Convert ms -> µs, but avoid double-converting if already in µs.
  const toMicros = (ts: number) => (ts > 1e14 ? ts : ts * 1000);
  const trialGazePointsMicros = trialGazePoints.map(p => ({
    ...p,
    timestamp: toMicros(p.timestamp),
  }));

  const payload = {
    session_id: sessionId,
    trial_id: trialId,
    started_at_ms: startedAtMs,
    submitted_at_ms: submittedAtMs,
    trial_gaze_points: trialGazePointsMicros,
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_PII_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  const res = await fetch(`${BASE_URL}/api/experiment/trial_complete`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to submit trial_complete: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Get current user-level gaze statistics
 */
export async function getUserGazeStats(sessionId: number) {
  const res = await fetch(`${BASE_URL}/api/experiment/user_gaze_stats/${sessionId}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch user gaze stats: ${res.status}`);
  }
  return res.json();
}

/**
 * Export complete user-level gaze data
 */
export async function exportUserGazeData(sessionId: number) {
  const res = await fetch(`${BASE_URL}/api/experiment/user_gaze_export/${sessionId}`);
  if (!res.ok) {
    throw new Error(`Failed to export user gaze data: ${res.status}`);
  }
  return res.json();
}



/**
 * Submit topic selection
 */
export async function submitTopicSelection(sessionId: number, selectedTopicIds: number[]) {
  const payload = {
    session_id: sessionId,
    selected_topic_ids: selectedTopicIds,
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_PII_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  const res = await fetch(`${BASE_URL}/api/experiment/topic_selection`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to submit topic selection: ${res.status} ${text}`);
  }
  return res.json();
}

/**
 * Submit pre-experiment informed consent (flags + signature).
 * Persists non-PII consent flags in main DB and signature in consent DB.
 */
export async function submitConsent(
  sessionId: number,
  consentFlags: Record<string, boolean>,
  futureShare: boolean,
  consentDate: string,
  signature: string
) {
  const payload = {
    session_id: sessionId,
    consent_flags: consentFlags,
    future_share: futureShare,
    consent_date: consentDate,
    signature,
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_PII_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  const res = await fetch(`${BASE_URL}/api/experiment/consent`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to submit consent: ${res.status} ${text}`);
  }
  return res.json();
}


