export type Condition = 'non_hallucinated' | 'hallucinated';

export interface TrialItemId {
  lectureId: number; // 1..6
  questionId: number; // 1..12
  condition: Condition; // two per question
}

export interface TrialItem extends TrialItemId {
  id: string; // unique key like "L1-Q1-hallucinated"
  userQuestion: string;
  aiAnswer: string;
}

export interface QuestionnaireResponse {
  trialId: string;
  // Q1: Does this answer contain made-up information?
  q1_hallucinated: boolean;
  // Q2: Mental Demand (0-20)
  q2_mental_demand: number;

  startedAt: number;
  finishedReadingAt: number;
  submittedAt: number;
}
