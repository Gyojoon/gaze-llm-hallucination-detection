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
  q1_type: 'no' | 'yes';
  // Q2: Extent of Hallucination (Removed/Deprecated)
  q2_extent: string | null;
  // Q3: Confidence (Removed/Deprecated)
  q3_confidence: number | null;
  // Q2 (New): Mental Demand (0-20)
  q4_mental_demand: number; // Keeping internal key name but logic treats it as Q2

  startedAt: number;
  finishedReadingAt: number;
  submittedAt: number;
}

export interface PrivacyConsent {
  privacyConsent: boolean;
  shareDataConsent: boolean;
  signature: string;
  consentDate: string;
}




