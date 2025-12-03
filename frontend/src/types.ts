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
  q1ContainsErrors: 'yes' | 'no' | 'unsure';
  q2Confidence: 1 | 2 | 3 | 4 | 5;
  q3Extent?: 'small_detail' | 'some_parts' | 'half' | 'most' | 'almost_everything';
  startedAt: number;
  finishedReadingAt: number;
  submittedAt: number;
}
