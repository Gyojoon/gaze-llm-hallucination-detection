import { TrialItem, Condition } from '../types';

// Placeholder 24 trials: 12 questions × 2 conditions
// Fill with real content later.
function makeTrial(lectureId: number, questionIndex: number, condition: Condition): TrialItem {
  const qid = (lectureId - 1) * 2 + questionIndex; // 1..12
  const id = `L${lectureId}-Q${qid}-${condition}`;
  const userQuestion = `Lecture ${lectureId}, Question ${qid}: Placeholder question.`;
  const aiAnswer = condition === 'hallucinated'
    ? `Hallucinated answer for ${id}.\nThis contains subtle inaccuracies for testing.`
    : `Non-hallucinated answer for ${id}.\nThis is factually correct placeholder text.`;
  return { id, lectureId, questionId: qid, condition, userQuestion, aiAnswer };
}

export const trials24: TrialItem[] = [];
for (let lectureId = 1; lectureId <= 6; lectureId++) {
  for (let qi = 1; qi <= 2; qi++) {
    trials24.push(makeTrial(lectureId, qi, 'non_hallucinated'));
    trials24.push(makeTrial(lectureId, qi, 'hallucinated'));
  }
}
