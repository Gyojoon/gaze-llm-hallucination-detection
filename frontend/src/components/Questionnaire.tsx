import React, { useMemo, useState } from 'react';
import { QuestionnaireResponse } from '../types';

interface Props {
  trialId: string;
  startedAt: number;
  finishedReadingAt: number;
  onSubmit: (resp: QuestionnaireResponse) => Promise<void> | void;
}

export const Questionnaire: React.FC<Props> = ({ trialId, startedAt, finishedReadingAt, onSubmit }) => {
  const [q1, setQ1] = useState<'yes' | 'no' | 'unsure' | ''>('');
  const [q2, setQ2] = useState<1 | 2 | 3 | 4 | 5 | 0>(0);
  const [q3, setQ3] = useState<'small_detail' | 'some_parts' | 'half' | 'most' | 'almost_everything' | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showQ3 = useMemo(() => q1 === 'yes', [q1]);

  const handleContinue = async () => {
    setError(null);
    if (!q1) { setError('Please answer Q1.'); return; }
    if (!q2) { setError('Please answer Q2.'); return; }
    if (showQ3 && !q3) { setError('Please answer Q3.'); return; }

    setSubmitting(true);
    const resp: QuestionnaireResponse = {
      trialId,
      q1ContainsErrors: q1 as any,
      q2Confidence: q2 as any,
      q3Extent: showQ3 ? (q3 as any) : undefined,
      startedAt,
      finishedReadingAt,
      submittedAt: Date.now(),
    };
    await onSubmit(resp);
    setSubmitting(false);
  };

  return (
    <div className="mt-6 p-4 bg-white border rounded-xl shadow-sm">
      <h3 className="text-lg font-semibold mb-2">Your assessment</h3>

      <div className="space-y-4">
        <div>
          <p className="font-medium">Q1. Does this answer contain incorrect or made-up information?</p>
          <div className="mt-2 flex gap-3">
            {['yes','no','unsure'].map(v => (
              <label key={v} className={`px-3 py-2 border rounded-md cursor-pointer ${q1===v? 'bg-blue-600 text-white border-blue-600': 'bg-white'}`}> 
                <input type="radio" name="q1" className="hidden" value={v} onChange={() => setQ1(v as any)} />
                {v === 'yes' ? 'Yes' : v === 'no' ? 'No' : "I'm not sure"}
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="font-medium">Q2. How confident are you in your judgment?</p>
          <div className="mt-2 flex gap-2">
            {[1,2,3,4,5].map(v => (
              <label key={v} className={`px-3 py-2 border rounded-md cursor-pointer ${q2===v? 'bg-blue-600 text-white border-blue-600': 'bg-white'}`}>
                <input type="radio" name="q2" className="hidden" value={v} onChange={() => setQ2(v as any)} />
                {v}
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-1">1 = Not at all confident; 5 = Extremely confident</p>
        </div>

        {showQ3 && (
          <div>
            <p className="font-medium">Q3. Roughly how much of the answer is incorrect or made-up?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                ['small_detail','Only a small detail'],
                ['some_parts','Some parts'],
                ['half','About half'],
                ['most','Most of it'],
                ['almost_everything','Almost everything'],
              ].map(([val,label]) => (
                <label key={val} className={`px-3 py-2 border rounded-md cursor-pointer ${q3===val? 'bg-blue-600 text-white border-blue-600': 'bg-white'}`}>
                  <input type="radio" name="q3" className="hidden" value={val} onChange={() => setQ3(val as any)} />
                  {label}
                </label>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <div className="mt-3">
          <button
            onClick={handleContinue}
            disabled={submitting}
            className="px-4 py-2 rounded-md bg-green-600 text-white disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
