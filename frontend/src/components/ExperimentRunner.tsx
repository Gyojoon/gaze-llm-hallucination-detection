import React, { useState } from 'react';
import { useTypingAnswer } from '../hooks/useTypingAnswer';
import { Questionnaire } from './Questionnaire';
import { QuestionnaireResponse } from '../types';
import { TrialItem } from '../types.experiment';
import { GazeOverlay } from './GazeOverlay';
import { TrackedText } from './TrackedText';
import {
  submitQuestionnaire,
  submitDoneReading,
  startGazeBuffering,
  getAndClearGazeBuffer,
  peekGazeBuffer
} from '../api/experiment';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface Props {
  sessionId: number;
  trials: TrialItem[];
  onComplete: () => void;
  showGazeDot?: boolean;
}

export const ExperimentRunner: React.FC<Props> = ({ sessionId, trials, onComplete, showGazeDot }) => {
  // State

  const [index, setIndex] = useState<number>(0);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [waitingForResponse, setWaitingForResponse] = useState(false);
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [finishedReadingAtMs, setFinishedReadingAtMs] = useState<number | null>(null);
  const [readingStartTimeMs, setReadingStartTimeMs] = useState<number | null>(null);
  const [readingGazeSnapshot, setReadingGazeSnapshot] = useState<ReturnType<typeof peekGazeBuffer> | null>(null);

  const current = trials[index];
  // Delay typing start until we actually show the assistant response to avoid pre-generating during the "Thinking" phase.
  const typing = useTypingAnswer(waitingForResponse ? current?.aiAnswer ?? '' : '');

  // Avoid calling Date.now() during render (React purity rule).
  // We only need a stable timestamp value for payloads; when a user clicks
  // "Done reading" we set `finishedReadingAtMs`.
  const finishedReadingAtForQuestionnaire = finishedReadingAtMs ?? (typing.startedAt ?? 0);

  // Keep gaze tracking active through the in-trial questionnaire.
  const isGazeTrackingActive = Boolean(typing.startedAt);

  // Block split: first 12 trials -> no questionnaire; last 12 -> show questionnaire.
  // If the trial count differs (e.g., dev subsets), fall back to a half split.
  const splitIndex = trials.length >= 24 ? 12 : Math.floor(trials.length / 2);
  const includeQuestionnaire = index >= splitIndex;
  const trialBlock: 1 | 2 = index < splitIndex ? 1 : 2;

  const advanceToNextTrial = () => {
    if (index < trials.length - 1) {
      setChatHistory([]);
      setIsThinking(false);
      setWaitingForResponse(false);
      setShowQuestionnaire(false);
      setFinishedReadingAtMs(null);
      setReadingStartTimeMs(null);
      setReadingGazeSnapshot(null);
      setIndex(i => i + 1);
    } else {
      onComplete();
    }
  };

  const handleQuestionClick = () => {
    if (waitingForResponse || isThinking || showQuestionnaire || !current) return;

    setChatHistory(prev => [...prev, { role: 'user', content: current.userQuestion }]);
    setIsThinking(true);
    setTimeout(() => {
      setIsThinking(false);
      setReadingStartTimeMs(Date.now());
      startGazeBuffering();
      setWaitingForResponse(true);
    }, 2000);
  };

  const handleDoneReading = async () => {
    if (!sessionId || !current) return;

    const finishedAt = Date.now();
    setFinishedReadingAtMs(finishedAt);

    if (!includeQuestionnaire) {
      // Block 1: no questionnaire. Process gaze now (this button is "Next Trial").
      const readingStart = readingStartTimeMs ?? (typing.startedAt ?? finishedAt);
      const readingPoints = getAndClearGazeBuffer();
      try {
        await submitDoneReading(sessionId, current.id, readingStart, finishedAt, readingPoints);
      } catch (e) {
        console.error('Failed to submit done_reading:', e);
        if (import.meta.env.DEV) {
          console.warn('Backend unavailable (Offline Mode). Proceeding anyway.');
        } else {
          alert(`Failed to submit done_reading: ${e instanceof Error ? e.message : 'Unknown error'}. Please try again.`);
          return;
        }
      }
      advanceToNextTrial();
      return;
    }

    // Block 2: snapshot reading-period gaze now, but run preprocessing when the trial ends
    // (on questionnaire submit / moving to next trial).
    setReadingGazeSnapshot(peekGazeBuffer());

    // Show questionnaire; gaze buffer continues collecting and is submitted alongside it.
    setShowQuestionnaire(true);
  };

  const handleSubmitQuestionnaire = async (resp: QuestionnaireResponse) => {
    if (!sessionId || !current) {
      alert('Error: Session not ready. Please try again.');
      return;
    }

    try {
      const trialGazePoints = getAndClearGazeBuffer();

      await submitQuestionnaire(
        sessionId,
        resp,
        trialGazePoints.length > 0 ? trialGazePoints : undefined
      );

      // Run fixation/saccade preprocessing when the trial actually completes.
      // Prefer the reading-period snapshot captured at "Done Reading".
      const readingStart = readingStartTimeMs ?? resp.startedAt;
      const readingEnd = finishedReadingAtMs ?? resp.finishedReadingAt;
      const readingPoints = readingGazeSnapshot ?? [];
      await submitDoneReading(sessionId, current.id, readingStart, readingEnd, readingPoints);
    } catch (e) {
      console.error('Failed to submit questionnaire:', e);
      if (import.meta.env.DEV) {
        console.warn('Backend unavailable (Offline Mode). Proceeding anyway.');
      } else {
        alert(`Failed to submit questionnaire: ${e instanceof Error ? e.message : 'Unknown error'}. Please try again.`);
        return; // Stop in production if save fails
      }
    }

    advanceToNextTrial();
  };



  if (!current) {
    return <div className="p-8 text-center">Loading experiment...</div>;
  }

  const includeHallucinationQuestion = true;

  return (
    <div className="h-screen flex flex-col max-w-4xl mx-auto px-4 py-2 overflow-hidden">
      {/* Gaze overlay - always active to collect gaze data when tracking */}
      <GazeOverlay enabled={isGazeTrackingActive} showGazeDot={showGazeDot} />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-2 flex justify-between items-center shadow-sm sticky top-0 z-10">
        <div className="flex items-center space-x-4">
          <div className="flex items-baseline space-x-2">
            <h1 className="text-xl font-bold text-gray-800">
              Trial <span className="text-blue-600">{index + 1}</span>
            </h1>
            <span className="text-gray-400 font-medium">/ {trials.length}</span>
          </div>
          <div className="h-6 w-px bg-gray-300"></div>
          {/* <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">
            {current.condition.replace('_', ' ')}
          </span> */}
        </div>

        <div className="flex items-center gap-4">
          {import.meta.env.DEV && (
            <button
              onClick={onComplete}
              className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-sm font-semibold transition-colors"
              title="Skip remaining trials and go to survey"
            >
              Skip to Review (Dev)
            </button>
          )}
          <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-300 ease-out"
              style={{ width: `${((index) / trials.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Main Content Area - Fixed Height */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Chat Area - Scrollable but contained */}
        <div className="flex-1 overflow-y-auto pr-2 scroll-smooth">
          {/* Initial State: Show Question Card if no history */}
          {chatHistory.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full animate-in fade-in zoom-in duration-300">
              <button
                onClick={handleQuestionClick}
                className="group relative bg-white p-8 rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl hover:border-blue-200 transition-all max-w-2xl w-full text-left"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 rounded-l-2xl group-hover:bg-blue-600 transition-colors" />
                <h3 className="text-lg font-semibold text-gray-500 mb-2 uppercase tracking-wide">Topic</h3>
                <div className="text-[20px] font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                  {/* Using 'initial-topic' so it's NOT counted as reading the question yet */}
                  <TrackedText text={current.userQuestion} prefix="initial-topic" />
                </div>
                <div className="mt-4 flex items-center text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Click to ask AI</span>
                  <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </button>
            </div>
          )}

          {/* Chat History */}
          <div className="space-y-5 pt-6 pb-2">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] p-4 rounded-2xl shadow-sm ${msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
                  }`}>
                  {msg.role === 'user' ? (
                    <div className="text-[20px] leading-relaxed">
                      {/* Using 'question' prefix for the user's question bubble */}
                      <TrackedText text={msg.content} prefix="question" />
                    </div>
                  ) : (
                    <div className="prose prose-blue max-w-none">
                      {/* Using 'response' prefix for previous assistant answers if any (though currently only 1 turn) */}
                      <TrackedText text={msg.content} prefix="response" />
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Thinking Indicator */}
            {isThinking && (
              <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2">
                <div className="bg-white border border-gray-200 text-gray-500 p-4 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-sm font-medium">Thinking...</span>
                </div>
              </div>
            )}

            {/* AI Typing Indicator & Response */}
            {waitingForResponse && (
              <div className="flex justify-start">
                <div className="max-w-[90%] p-4 rounded-2xl rounded-bl-none bg-white border border-gray-200 shadow-sm">
                  <div className="prose max-w-none text-gray-800 leading-relaxed">
                    <TrackedText text={typing.visible} prefix="response" />
                    {!typing.isDone && (
                      <span className="inline-block w-2 h-5 ml-1 bg-blue-500 animate-pulse align-middle" />
                    )}
                  </div>

                  {/* Rate Response Button */}
                  {typing.isDone && !showQuestionnaire && (
                    <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end animate-in fade-in slide-in-from-bottom-2">
                      <button
                        onClick={handleDoneReading}
                        className="px-6 py-2 bg-green-600 text-white rounded-full font-bold hover:bg-green-700 shadow-md transition-all transform hover:scale-105 flex items-center gap-2"
                      >
                        <span>{includeQuestionnaire ? 'Rate Response' : 'Next Trial'}</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Inline Questionnaire */}
        {showQuestionnaire && includeQuestionnaire && (
          <div className="mt-4 pt-4 border-t border-gray-200 shrink-0 animate-in fade-in slide-in-from-bottom-8 duration-500 max-h-[50vh] overflow-y-auto">
            <Questionnaire
              trialId={current.id}
              startedAt={typing.startedAt ?? 0}
              finishedReadingAt={finishedReadingAtForQuestionnaire}
              includeHallucinationQuestion={includeHallucinationQuestion}
              trialBlock={trialBlock}
              onSubmit={handleSubmitQuestionnaire}
            />
          </div>
        )}
      </div>
    </div>
  );
};
