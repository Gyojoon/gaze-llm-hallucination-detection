import { QuestionnaireResponse } from '../types';
import { debug } from '../lib/logger';

const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:8002';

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
export async function submitDemographics(sessionId: number, demographics: Record<string, unknown>, consentData: any | null) {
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

    // Legacy fields that we still want to populate if possible
    english_proficiency: demographics.primaryLanguage,
    llm_usage_frequency: 'Daily',
    ai_trust: 'High',
    ai_hallucination_experience: 'Low',

    // Map eyeConditions to legacy vision_conditions field
    vision_conditions: demographics.eyeConditions || [],

    // Privacy Consent from Intro step
    privacy_consent: consentData?.privacyConsent ?? false,
    share_data_consent: consentData?.shareDataConsent ?? false,
    signature: consentData?.signature ?? 'Pending',
    consent_date: consentData?.consentDate ?? new Date().toISOString(),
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
export async function submitPostSurvey(sessionId: number, survey: any, consentData: any | null) {
  // 1. Submit Demographics first (bundled in survey object)
  try {
    await submitDemographics(sessionId, survey, consentData);
    debug('Demographics submitted successfully as part of post-survey');
  } catch (error) {
    console.error('Failed to submit demographics (continuing to survey):', error);
  }

  // 2. Submit Post-Survey
  const payload = {
    session_id: sessionId,
    llm_usage_models: survey.llmUsage_models,
    llm_usage_models_other: survey.llmUsage_modelsOther,
    llm_usage_history: survey.llmUsage_history,
    llm_usage_frequency: survey.llmUsage_frequency,
    llm_usage_tasks: survey.llmUsage_tasks,
    llm_usage_tasks_other: survey.llmUsage_tasksOther,

    trust_dismay: survey.trust_dismay,
    trust_wellbeing: survey.trust_wellbeing,
    trust_prompting: survey.trust_prompting,
    trust_rely: survey.trust_rely,
    trust_last_word: survey.trust_lastWord,
    trust_more_than_people: survey.trust_moreThanPeople,

    critical_reliant: survey.critical_reliant,
    critical_security: survey.critical_security,
    critical_exposure: survey.critical_exposure,
    critical_fact_check: survey.critical_factCheck,
    critical_dependent: survey.critical_dependent,

    literacy_black_box: survey.literacy_blackBox,

    tech_understand: survey.tech_understand,
    tech_basic: survey.tech_basic,

    errors_description: survey.errors_description,
    errors_verification_strategy: survey.errors_verificationStrategy,
    errors_confidence: survey.errors_confidence,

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
