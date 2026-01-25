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
  // Q1: Does this answer contain made-up information?
  q1_hallucinated: boolean | null;
  q1_hallucinated_asked: boolean;
  trial_block: 1 | 2;
  // Q2: Mental Demand (0-20)
  q2_mental_demand: number;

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




