import React, { useState } from 'react';
import { debug } from '../lib/logger';
import { QuestionnaireResponse } from '../types';

interface Props {
  trialId: string;
  startedAt: number;
  finishedReadingAt: number;
  onSubmit: (resp: QuestionnaireResponse) => Promise<void> | void;
}

export const Questionnaire: React.FC<Props> = ({ trialId, startedAt, finishedReadingAt, onSubmit }) => {
  const [q1, setQ1] = useState<QuestionnaireResponse['q1_type'] | null>(null);
  // Q4 becomes our new Q2
  const [q4, setQ4] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    submitData();
  };

  const submitData = async () => {
    if (!q1 || q4 === null) {
      console.warn('Validation failed:', { q1, q4 });
      return;
    }

    setSubmitting(true);

    try {
      const resp: QuestionnaireResponse = {
        trialId,
        q1_type: q1,
        q2_extent: null, // Removed
        q3_confidence: null, // Removed
        q4_mental_demand: q4,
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

  const q1Options: { value: QuestionnaireResponse['q1_type']; label: string }[] = [
    { value: 'no', label: 'No' },
    { value: 'yes', label: 'Yes' },
  ];

  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 shadow-inner max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Q1 */}
        <div className="space-y-2">
          <label className="block text-base font-bold text-gray-800">
            1. Does this answer contain made-up information?
          </label>
          <div className="flex gap-3">
            {q1Options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setQ1(opt.value)}
                className={`flex-1 px-4 py-2 rounded-lg border text-sm font-bold transition-all shadow-sm ${q1 === opt.value
                  ? opt.value === 'no' ? 'bg-green-600 text-white border-green-600' : 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Q2 (Formerly Q4) Mental Demand (0-20) */}
        <div className="space-y-2 pt-3 border-t border-gray-200">
          <div className="flex justify-between items-end mb-1">
            <label className="block text-base font-bold text-gray-800">
              2. How mentally demanding was the task? <span className="text-xs font-normal text-gray-500 ml-2">(0-20)</span>
            </label>
            <span className="text-lg font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100 min-w-[2.5rem] text-center">
              {q4 !== null ? q4 : '-'}
            </span>
          </div>

          <div className="relative pt-4 pb-1 px-2">
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={q4 ?? 0}
              onChange={(e) => setQ4(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 hover:accent-blue-700 transition-colors"
            />
            <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-medium uppercase tracking-wide">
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

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !q1 || q4 === null}
            className="px-8 py-2 bg-gray-900 hover:bg-black text-white text-sm font-bold rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {submitting ? 'Submitting...' : 'Submit & Next Trial'}
          </button>
        </div>
      </form>
    </div>
  );
};
