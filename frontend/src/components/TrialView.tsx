import React, { useEffect, useMemo, useState } from 'react';
import { trials24 } from '../data/trials';
import { useTypingAnswer } from '../hooks/useTypingAnswer';
import { Questionnaire } from './Questionnaire';
import { GazeOverlay } from './GazeOverlay';
import { QuestionnaireResponse } from '../types';
import { 
  submitQuestionnaire, 
  submitDoneReading, 
  startGazeBuffering, 
  getAndClearGazeBuffer
} from '../api/experiment';
import { orderForParticipant } from '../lib/latinSquare';
import { createSession } from '../api/session';

const formatTextToParagraphs = (text: string) => text.split('\n').map((p, i) => (
  <p key={i} className="mb-3 leading-relaxed">{p}</p>
));

const ItemProgress: React.FC<{ index: number; total: number }> = ({ index, total }) => (
  <div className="text-sm text-gray-600">Item {index} of {total}</div>
);

export const TrialView: React.FC = () => {
  const [readingDone, setReadingDone] = useState(false);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [participantId] = useState<string>('PILOT-DEV');
  const [order, setOrder] = useState<number[]>([]);
  const [index, setIndex] = useState<number>(0);
  const [doneReadingLoading, setDoneReadingLoading] = useState(false);

  useEffect(() => {
    setOrder(orderForParticipant(participantId, trials24.length));
  }, [participantId]);

  const current = order.length ? trials24[order[index]] : trials24[0];
  const typing = useTypingAnswer(current.aiAnswer);

  const canProceed = useMemo(() => typing.isDone && !readingDone, [typing.isDone, readingDone]);

  useEffect(() => {
    // Create a backend session on mount
    (async () => {
      try {
        const session = await createSession('PILOT-DEV', { source: 'frontend', trial: 'single' });
        setSessionId(session.id);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  // Start gaze buffering when text starts appearing (typing starts)
  useEffect(() => {
    if (typing.startedAt && !readingDone) {
      startGazeBuffering();
    }
  }, [typing.startedAt, readingDone]);

  /**
   * Option B: Handle "Done Reading" button click
   * 
   * 1. Capture end time (finishedReadingAt)
   * 2. Get buffered gaze points from reading phase
   * 3. Send to backend for preprocessing
   * 4. Store trial-level data
   * 5. Update user-level aggregation
   */
  const handleDoneReading = async () => {
    if (!sessionId) {
      setSubmitError('No session ID');
      return;
    }

    setDoneReadingLoading(true);
    setSubmitError(null);

    try {
      // Get gaze points collected during reading
      const gazePoints = getAndClearGazeBuffer();
      const finishedReadingAt = Date.now();

      console.log(`[Trial ${current.id}] Done reading at ${finishedReadingAt}`);
      console.log(`  - Started at: ${typing.startedAt}`);
      console.log(`  - Reading duration: ${finishedReadingAt - (typing.startedAt ?? 0)}ms`);
      console.log(`  - Gaze points collected: ${gazePoints.length}`);

      // Submit done reading event
      const response = await submitDoneReading(
        sessionId,
        current.id,
        typing.startedAt ?? 0,
        finishedReadingAt,
        gazePoints
      );

      console.log('Done reading response:', response);

      setReadingDone(true);
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Failed to process done reading';
      setSubmitError(errorMessage);
      console.error('Error in handleDoneReading:', e);
    } finally {
      setDoneReadingLoading(false);
    }
  };

  const handleSubmitQuestionnaire = async (resp: QuestionnaireResponse) => {
    setSubmitError(null);
    try {
      if (!sessionId) throw new Error('No sessionId');
      await submitQuestionnaire(sessionId, resp);
      setSubmitted(true);
      console.log('Questionnaire submitted', resp);
      
      // advance to next trial
      setTimeout(() => {
        setReadingDone(false);
        setSubmitted(false);
        setIndex(i => Math.min(i + 1, (order.length || trials24.length) - 1));
      }, 600);
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Failed to submit';
      setSubmitError(errorMessage);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-4">
        <ItemProgress index={Math.min(index + 1, 24)} total={24} />
        <span className="text-xs text-gray-500">Session {sessionId ?? '…'}</span>
      </div>

      <div className="space-y-6">
        {!readingDone && (
          <div className="bg-white border rounded-xl shadow-sm">
            <div className="px-5 pt-4">
              <div className="text-gray-700 text-sm mb-1">User</div>
              <div className="px-4 py-3 rounded-lg bg-gray-100 text-gray-900">{current.userQuestion}</div>
            </div>

            <div className="px-5 pb-4 mt-4">
              <div className="text-gray-700 text-sm mb-1">Assistant</div>
              <div className="relative">
                <div className="px-4 py-3 rounded-lg bg-blue-50 border border-blue-100 text-gray-900">
                  {formatTextToParagraphs(typing.visible)}
                </div>
                {!typing.isDone && (
                  <div className="absolute left-4 bottom-3 w-3 h-5 bg-blue-500 animate-pulse rounded-sm" />
                )}
              </div>

              <div className="mt-4">
                <button
                  onClick={handleDoneReading}
                  disabled={!canProceed || doneReadingLoading}
                  className="px-4 py-2 rounded-md bg-blue-600 text-white disabled:bg-gray-300 disabled:text-gray-600"
                >
                  {doneReadingLoading ? 'Processing…' : (typing.isDone ? 'Done reading' : 'Answer is loading…')}
                </button>
              </div>
            </div>
          </div>
        )}

        {readingDone && typing.startedAt && (
          <Questionnaire
            trialId={current.id}
            startedAt={typing.startedAt}
            finishedReadingAt={typing.finishedAt ?? Date.now()}
            onSubmit={handleSubmitQuestionnaire}
          />
        )}

        {submitError && (
          <p className="mt-4 text-sm text-red-700">{submitError}</p>
        )}
        {submitted && (
          <p className="mt-4 text-sm text-green-700">Saved. Next trial coming soon…</p>
        )}
      </div>

      <GazeOverlay enabled={true} />
    </div>
  );
};

export default TrialView;
