export type Condition = 'non_hallucinated' | 'hallucinated';

export interface TrialItemId {
  lectureId: number;
  questionId: number;
  condition: Condition;
}

export interface TrialItem extends TrialItemId {
  id: string;
  topicSummary: string;
  userQuestion: string;
  aiAnswer: string;
}

export interface QuestionnaireResponse {
  trialId: string;
  // Q1: Hallucination Type
  q1_type: 'no' | 'factual_incorrectness' | 'invention' | 'irrelevant_output' | 'logical_contradiction';
  // Q2: Extent of Hallucination
  q2_extent: 'small_detail' | 'some_parts' | 'about_half' | 'most_of_it' | 'almost_everything' | null; // null if Q1 is 'no'
  // Q3: Confidence
  q3_confidence: 1 | 2 | 3 | 4 | 5;

  startedAt: number;
  finishedReadingAt: number;
  submittedAt: number;
}

export interface Demographics {
  // Part A: Participant Information
  ageRange: string;
  gender: string;
  genderSelfDescribe?: string;
  education: string;
  educationOther?: string;
  fieldOfStudy: string;
  fieldOfStudyOther?: string;
  englishProficiency: string;
  llmUsageFrequency: string;
  aiTrust: string;
  aiHallucinationExperience: string;
  visionConditions: string[];
  visionConditionOther?: string;

  // Privacy Consent
  privacyConsent: boolean; // Confirms all mandatory checkboxes
  shareDataConsent: boolean;
  summaryConsent: boolean;
  summaryEmail?: string;
  signature: string;
  consentDate: string;
}

export interface PostSurvey {
  instructionClarity: string;
  equipmentComfort: string;
  taskFlow: string;
  taskConfidence: string;
  cognitiveLoad: string;
  comments?: string;
}
