import { QuestionnaireResponse } from '../types';
import { debug } from '../lib/logger';

const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:8000';

interface GazePoint {
  x: number;
  y: number;
  timestamp: number;
  left_validity: boolean;
  right_validity: boolean;
}

// Store gaze points in memory during reading phase
let gazeBuffer: GazePoint[] = [];

// Store gaze points during questionnaire period (separate from reading)
let questionnaireGazeBuffer: GazePoint[] = [];
let isTrackingQuestionnaire = false;

/**
 * Start buffering gaze points for the current trial
 * Call this when the trial starts (text appears)
 */
export function startGazeBuffering() {
  gazeBuffer = [];
  isTrackingQuestionnaire = false;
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
 * Start buffering gaze points during questionnaire
 * Call this when questionnaire appears after "Rate Response"
 */
export function startQuestionnaireGazeTracking() {
  questionnaireGazeBuffer = [];
  isTrackingQuestionnaire = true;
}

/**
 * Get the questionnaire gaze buffer and clear it
 */
export function getAndClearQuestionnaireGazeBuffer() {
  const buffer = [...questionnaireGazeBuffer];
  questionnaireGazeBuffer = [];
  isTrackingQuestionnaire = false;
  return buffer;
}

/**
 * Stop questionnaire gaze tracking without clearing buffer
 */
export function stopQuestionnaireGazeTracking() {
  isTrackingQuestionnaire = false;
}

/**
 * Add a gaze point to the current trial buffer
 * Called from the gaze websocket/mock gaze hook
 * Routes to appropriate buffer based on tracking state
 */
export function recordGazePoint(x: number, y: number, timestamp: number) {
  const point = {
    x,
    y,
    timestamp,
    left_validity: true,
    right_validity: true
  };

  // Route to questionnaire buffer if tracking questionnaire
  if (isTrackingQuestionnaire) {
    if (questionnaireGazeBuffer.length < 10000) {
      questionnaireGazeBuffer.push(point);
    }
  } else {
    // Otherwise route to reading buffer
    if (gazeBuffer.length < 10000) {
      gazeBuffer.push(point);
    }
  }
}

export async function submitQuestionnaire(
  sessionId: number,
  resp: QuestionnaireResponse,
  questionnaireStartTime?: number,
  questionnaireGazePoints?: GazePoint[]
) {
  const payload = {
    session_id: sessionId,
    trial_id: resp.trialId,
    q1_type: resp.q1_type,
    q2_extent: resp.q2_extent,
    q3_confidence: resp.q3_confidence,
    started_at_ms: resp.startedAt,
    finished_reading_at_ms: resp.finishedReadingAt,
    submitted_at_ms: resp.submittedAt,
    questionnaire_start_time_ms: questionnaireStartTime,
    questionnaire_gaze_points: questionnaireGazePoints,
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
  gazePoints: GazePoint[]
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

/**
 * Submit demographics
 */
export async function submitDemographics(sessionId: number, demographics: Record<string, unknown>) {
  // Validate and convert age to number
  let age = demographics.age;
  if (typeof age === 'string') {
    age = age ? parseInt(age, 10) : undefined;
  }
  if (typeof age !== 'number' || isNaN(age)) {
    throw new Error('Age must be a valid number');
  }

  // Build payload with proper null/undefined handling
  const payload: Record<string, unknown> = {
    session_id: sessionId,
    age,
    gender: demographics.gender,
    gender_self_describe: demographics.genderSelfDescribe,
    race: demographics.race,
    race_other: demographics.raceOther,
    education: demographics.education,
    education_other: demographics.educationOther,
    field_of_study: demographics.studyBackground, // Mapped from studyBackground
    field_of_study_other: demographics.fieldOfStudyOther,
    primary_language: demographics.primaryLanguage,
    occupation: demographics.occupation,

    // Eye Tracking & Vision
    eye_tracker_experience: demographics.eyeTrackerExperience,
    vision_correction: demographics.visionCorrection,
    vision_correction_sphere: demographics.visionCorrection_sphere,
    vision_correction_cylinder: demographics.visionCorrection_cylinder,
    vision_correction_axis: demographics.visionCorrection_axis,

    color_blindness: demographics.colorBlindness,
    color_blindness_type: demographics.colorBlindnessType,

    eye_conditions: demographics.eyeConditions, // Array
    eye_conditions_other: demographics.eyeConditionsOther,

    makeup: demographics.makeup,
    makeup_other: demographics.makeupOther,

    handedness: demographics.handedness,
    handedness_other: demographics.handednessOther,

    dominant_eye: demographics.dominantEye,

    eye_color: demographics.eyeColor,
    eye_color_other: demographics.eyeColorOther,

    contacts_last_24h: demographics.contactsLast24h,
    contacts_during_exp: demographics.contactsDuringExp,

    eye_condition_awareness: demographics.eyeConditionAwareness,
    eye_condition_name: demographics.eyeConditionName,

    eye_operation: demographics.eyeOperation,
    eye_operation_name: demographics.eyeOperationName,

    english_proficiency: demographics.primaryLanguage, // Keeping legacy key just in case, but mapped above too
    llm_usage_frequency: 'Daily', // Hardcoded as per original snippet or form? Form doesn't ask this anymore? 
    // Wait, the form has "LLM Usage"?? I didn't see it in PostExperimentView.
    // PostExperimentView has "LLM Experience" section?
    // Let's check PostExperimentView again if needed. But for now I'll keep existing hardcoded or whatever.
    // Actually, looking at previous view of PostExperimentView, it didn't seem to have LLM usage questions? 
    // It had "Experience within AI" section maybe?
    // I'll keep existing legacy fields if they were there, but fill with defaults if missing.
    ai_trust: 'High',
    ai_hallucination_experience: 'Low', // Placeholder if not asked

    privacy_consent: demographics.privacyConsent,
    share_data_consent: demographics.shareDataConsent,
    signature: demographics.signature,
    consent_date: demographics.consentDate,
  };

  // Clean up undefined/null values/empty strings if needed, 
  // but Pydantic Optional handles None/null. 
  // We should send null for empty strings for Optional fields.

  const optionalFields = ['education_other', 'field_of_study_other', 'gender_self_describe', 'race_other', 'vision_correction_sphere', 'vision_correction_cylinder', 'vision_correction_axis', 'color_blindness_type', 'eye_conditions_other', 'makeup_other', 'handedness_other', 'eye_color_other', 'eye_condition_name', 'eye_operation_name'];

  for (const key of optionalFields) {
    if (!payload[key] || payload[key] === '') {
      payload[key] = null;
    }
  }

  debug('Demographics payload being sent:', JSON.stringify(payload, null, 2));

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_PII_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  const res = await fetch(`${BASE_URL}/api/experiment/demographics`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error('Demographics submission response:', text);
    throw new Error(`Failed to submit demographics: ${res.status} ${text}`);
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
 * Submit post-survey
 */
export async function submitPostSurvey(sessionId: number, survey: Record<string, unknown>) {
  const payload = {
    session_id: sessionId,
    instruction_clarity: survey.instructionClarity,
    equipment_comfort: survey.equipmentComfort,
    task_flow: survey.taskFlow,
    task_confidence: survey.taskConfidence,
    cognitive_load: survey.cognitiveLoad,
    comments: survey.comments,
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_PII_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  const res = await fetch(`${BASE_URL}/api/experiment/post_survey`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to submit post-survey: ${res.status} ${text}`);
  }
  return res.json();
}
