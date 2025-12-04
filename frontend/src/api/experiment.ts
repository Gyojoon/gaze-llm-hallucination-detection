import { QuestionnaireResponse } from '../types';

const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:8002';

// Store gaze points in memory during reading phase
let gazeBuffer: any[] = [];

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
 * Add a gaze point to the current trial buffer
 * Called from the gaze websocket/mock gaze hook
 */
export function recordGazePoint(x: number, y: number, timestamp: number) {
  if (gazeBuffer.length < 10000) { // Limit buffer to prevent memory issues
    gazeBuffer.push({
      x,
      y,
      timestamp,
      left_validity: true,
      right_validity: true
    });
  }
}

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

/**
 * Submit "Done Reading" event with trial gaze data (Option B)
 * 
 * Called when user clicks "Done Reading" button.
 * Sends:
 * - Trial ID
 * - Reading start/end times
 * - All gaze points collected during reading phase
 * 
 * Returns trial-level gaze data summary
 */
export async function submitDoneReading(
  sessionId: number,
  trialId: string,
  readingStartTimeMs: number,
  readingEndTimeMs: number,
  gazePoints: any[]
) {
  const payload = {
    session_id: sessionId,
    trial_id: trialId,
    reading_start_time_ms: readingStartTimeMs,
    reading_end_time_ms: readingEndTimeMs,
    raw_gaze_points: gazePoints,
  };

  const res = await fetch(`${BASE_URL}/api/experiment/done_reading`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to submit done_reading: ${res.status} ${text}`);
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
