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
