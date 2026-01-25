import React, { useState } from 'react';
import { debug } from '../lib/logger';
import { QuestionnaireResponse } from '../types';

interface Props {
  trialId: string;
  startedAt: number;
  finishedReadingAt: number;
  includeHallucinationQuestion: boolean;
  trialBlock: 1 | 2;
  onSubmit: (resp: QuestionnaireResponse) => Promise<void> | void;
}

export const Questionnaire: React.FC<Props> = ({ trialId, startedAt, finishedReadingAt, includeHallucinationQuestion, trialBlock, onSubmit }) => {
  const [q1, setQ1] = useState<boolean | null>(null);
  const [q4, setQ4] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    submitData();
  };

  const submitData = async () => {
    if ((includeHallucinationQuestion && q1 === null) || q4 === null) {
      console.warn('Validation failed:', { includeHallucinationQuestion, q1, q4 });
      return;
    }

    setSubmitting(true);

    try {
      const resp: QuestionnaireResponse = {
        trialId,
        q1_hallucinated: includeHallucinationQuestion ? q1 : null,
        q1_hallucinated_asked: includeHallucinationQuestion,
        trial_block: trialBlock,
        q2_mental_demand: q4,
        startedAt,
        finishedReadingAt,
        submittedAt: Date.now()
      };

      debug('Submitting questionnaire:', resp);
      await onSubmit(resp);
      debug('Questionnaire onSubmit completed');
    } catch (error) {
      console.error('Error in questionnaire submission:', error);
      alert(`Submission failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const q1Options: { value: boolean; label: string }[] = [
    { value: false, label: 'No' },
    { value: true, label: 'Yes' },
  ];

  return (
    <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 shadow-inner max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-2">

        {/* Q1 (Block 2 only) */}
        {includeHallucinationQuestion && (
          <div className="question-container flex items-center justify-between gap-4">
            <label
              className="question-label text-sm font-semibold whitespace-nowrap"
              data-word-id="questionnaire-hallucinated-label"
            >
              1. Does this answer contain made-up information?
            </label>
            <div className="answer-binary flex gap-2 w-64 shrink-0">
              {q1Options.map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setQ1(opt.value)}
                  data-word-id={`questionnaire-hallucinated-${opt.value ? 'yes' : 'no'}`}
                  className={`flex-1 py-1 px-2 rounded-lg border text-sm font-medium transition-all ${q1 === opt.value
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Q2 (Formerly Q4) Mental Demand (0-20) */}
        <div className="question-container">
          <div className="flex justify-between items-end mb-0">
            <label
              className="question-label text-sm font-semibold"
              data-word-id="questionnaire-mental-demand-label"
            >
              {includeHallucinationQuestion ? '2.' : '1.'} How mentally demanding was the task?{' '}
              <span className="text-gray-400 font-normal text-xs">(0-20)</span>
            </label>
            <span className="value-display text-sm font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
              {q4 !== null ? q4 : '-'}
            </span>
          </div>

          <div className="answer-slider">
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={q4 ?? 0}
              onChange={(e) => setQ4(parseInt(e.target.value))}
              data-word-id="questionnaire-mental-demand-slider"
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 hover:accent-blue-700 transition-colors"
            />
            <div className="answer-slider-labels flex justify-between text-xs text-gray-500 mt-1">
              <span>Very Low</span>
              <span>Very High</span>
            </div>
            {/* Tic marks simulation */}
            <div className="absolute top-4 left-2 right-2 flex justify-between pointer-events-none" aria-hidden="true">
              {[...Array(21)].map((_, i) => (
                <div key={i} className={`w-px bg-gray-300 ${i % 5 === 0 ? 'h-3' : 'h-1.5'}`}></div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting || (includeHallucinationQuestion && q1 === null) || q4 === null}
            data-word-id="questionnaire-submit"
            className="px-8 py-2 bg-gray-900 hover:bg-black text-white text-sm font-bold rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {submitting ? 'Submitting...' : 'Submit & Next Trial'}
          </button>
        </div>
      </form>
    </div>
  );
};
