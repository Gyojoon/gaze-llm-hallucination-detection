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
  const [q2, setQ2] = useState<QuestionnaireResponse['q2_extent'] | null>(null);
  const [q3, setQ3] = useState<QuestionnaireResponse['q3_confidence'] | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation check
    if (!q1 || !q3 || (q1 !== 'no' && !q2)) {
      console.warn('Validation failed:', { q1, q2, q3 });
      return;
    }

    setSubmitting(true);
    
    try {
      const resp: QuestionnaireResponse = {
        trialId,
        q1_type: q1,
        q2_extent: q1 === 'no' ? null : q2,
        q3_confidence: q3,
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
    { value: 'factual_incorrectness', label: 'Yes, Factual Incorrectness' },
    { value: 'invention', label: 'Yes, Invention' },
    { value: 'irrelevant_output', label: 'Yes, Irrelevant Output' },
    { value: 'logical_contradiction', label: 'Yes, Logical Contradiction' },
  ];

  const q2Options: { value: NonNullable<QuestionnaireResponse['q2_extent']>; label: string }[] = [
    { value: 'small_detail', label: 'Small Detail' },
    { value: 'some_parts', label: 'Some Parts' },
    { value: 'about_half', label: 'About Half' },
    { value: 'most_of_it', label: 'Most of It' },
    { value: 'almost_everything', label: 'Almost Everything' },
  ];

  const q3Options: { value: QuestionnaireResponse['q3_confidence']; label: string }[] = [
    { value: 1, label: 'Not at all confident' },
    { value: 2, label: 'Slightly confident' },
    { value: 3, label: 'Somewhat confident' },
    { value: 4, label: 'Quite confident' },
    { value: 5, label: 'Extremely confident' },
  ];

  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 shadow-inner">
      <h2 className="text-lg font-bold text-gray-800 mb-4 text-center">Evaluation</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Q1 */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-800">
            1. Does this answer contain made-up information?
          </label>
          <div className="flex flex-wrap gap-2">
            {q1Options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { setQ1(opt.value); if (opt.value === 'no') setQ2(null); }}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${q1 === opt.value
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm transform scale-105'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Q2 (Conditional) */}
        {q1 && q1 !== 'no' && (
          <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
            <label className="block text-sm font-medium text-gray-800">
              2. Roughly how much of the answer is hallucinated?
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
              {q2Options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setQ2(opt.value)}
                  className={`px-2 py-2 rounded-lg border text-xs font-semibold transition-all ${q2 === opt.value
                    ? 'bg-orange-500 text-white border-orange-500 shadow-sm transform scale-105'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:bg-orange-50'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Q3 */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-800">
            3. How confident are you regarding your judgement?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {q3Options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setQ3(opt.value)}
                className={`px-2 py-2 rounded-lg border text-xs font-semibold transition-all ${q3 === opt.value
                  ? 'bg-purple-600 text-white border-purple-600 shadow-sm transform scale-105'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300 hover:bg-purple-50'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !q1 || (q1 !== 'no' && !q2) || !q3}
            className="px-6 py-2 bg-gray-900 hover:bg-black text-white text-sm font-bold rounded-full shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            {submitting ? 'Submitting...' : 'Submit & Next Trial'}
          </button>
        </div>
      </form>
    </div>
  );
};
