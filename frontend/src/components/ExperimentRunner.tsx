import React, { useEffect, useState } from 'react';
import { useTypingAnswer } from '../hooks/useTypingAnswer';
import { Questionnaire } from './Questionnaire';
import { QuestionnaireResponse } from '../types';
import { TrialItem } from '../types.experiment';
import { GazeOverlay } from './GazeOverlay';
import {
  submitQuestionnaire,
  submitDoneReading,
  startGazeBuffering,
  getAndClearGazeBuffer,
  startQuestionnaireGazeTracking,
  getAndClearQuestionnaireGazeBuffer
} from '../api/experiment';

const formatTextToParagraphs = (text: string) => text.split('\n').map((p, i) => (
  <p key={i} className="mb-3 leading-relaxed">{p}</p>
));

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface Props {
  sessionId: number;
  trials: TrialItem[];
  onComplete: () => void;
}

export const ExperimentRunner: React.FC<Props> = ({ sessionId, trials, onComplete }) => {
  // State
  const [demographics, setDemographics] = useState<any>(null); // Storing consent for now
  const [index, setIndex] = useState<number>(0);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [waitingForResponse, setWaitingForResponse] = useState(false);
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [questionnaireStartTime, setQuestionnaireStartTime] = useState<number | null>(null);
  const [isGazeTrackingActive, setIsGazeTrackingActive] = useState(false);

  const current = trials[index];
  // Delay typing start until we actually show the assistant response to avoid pre-generating during the "Thinking" phase.
  const typing = useTypingAnswer(waitingForResponse ? current?.aiAnswer ?? '' : '');

  // Start gaze buffering when typing starts and enable gaze overlay
  useEffect(() => {
    if (typing.startedAt) {
      startGazeBuffering();
      setIsGazeTrackingActive(true);
    }
  }, [typing.startedAt]);

  // Stop gaze tracking when questionnaire appears
  useEffect(() => {
    if (showQuestionnaire) {
      setIsGazeTrackingActive(false);
    }
  }, [showQuestionnaire]);

  const handleQuestionClick = () => {
    if (waitingForResponse || isThinking || showQuestionnaire || !current) return;

    setChatHistory(prev => [...prev, { role: 'user', content: current.userQuestion }]);
    setIsThinking(true);
    setTimeout(() => {
      setIsThinking(false);
      setWaitingForResponse(true);
    }, 2000);
  };

  const handleDoneReading = async () => {
    if (!sessionId || !current) return;

    const gazePoints = getAndClearGazeBuffer();
    const finishedReadingAt = Date.now();

    try {
      await submitDoneReading(
        sessionId,
        current.id,
        typing.startedAt ?? 0,
        finishedReadingAt,
        gazePoints
      );
    } catch (e) {
      console.error('Failed to submit done reading', e);
      if (import.meta.env.DEV) {
        console.warn('Backend unavailable (Offline Mode). Proceeding anyway.');
      } else {
        // In production, we might want to stop here or retry, but for now we log.
        // If strict data integrity is required, return here.
      }
    }

    // Proceed to questionnaire regardless of backend status (for offline testing)
    const questionnaireStart = Date.now();
    setQuestionnaireStartTime(questionnaireStart);
    startQuestionnaireGazeTracking();
    setIsGazeTrackingActive(false);
    setShowQuestionnaire(true);
  };

  const handleSubmitQuestionnaire = async (resp: QuestionnaireResponse) => {
    if (!sessionId || !current) {
      alert('Error: Session not ready. Please try again.');
      return;
    }

    try {
      const questionnaireGazePoints = getAndClearQuestionnaireGazeBuffer();

      await submitQuestionnaire(
        sessionId,
        resp,
        questionnaireStartTime ?? undefined,
        questionnaireGazePoints.length > 0 ? questionnaireGazePoints : undefined
      );
    } catch (e) {
      console.error('Failed to submit questionnaire:', e);
      if (import.meta.env.DEV) {
        console.warn('Backend unavailable (Offline Mode). Proceeding anyway.');
      } else {
        alert(`Failed to submit questionnaire: ${e instanceof Error ? e.message : 'Unknown error'}. Please try again.`);
        return; // Stop in production if save fails
      }
    }

    if (index < trials.length - 1) {
      setChatHistory([]);
      setIsThinking(false);
      setWaitingForResponse(false);
      setShowQuestionnaire(false);
      setQuestionnaireStartTime(null);
      setIndex(i => i + 1);
    } else {
      onComplete();
    }
  };



  if (!current) {
    return <div className="p-8 text-center">Loading experiment...</div>;
  }

  return (
    <div className="h-screen flex flex-col max-w-4xl mx-auto px-4 py-4 overflow-hidden">
      {/* Gaze overlay - always active to collect gaze data when tracking */}
      <GazeOverlay enabled={isGazeTrackingActive} />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-10">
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
          <button
            onClick={onComplete}
            className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-sm font-semibold transition-colors"
            title="Skip remaining trials and go to survey"
          >
            Skip to Review (Dev)
          </button>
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
                <p className="text-2xl font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                  {current.userQuestion}
                </p>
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
          <div className="space-y-6 pb-4">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
                  }`}>
                  {msg.role === 'user' ? (
                    <p className="text-lg">{msg.content}</p>
                  ) : (
                    <div className="prose prose-blue max-w-none">
                      {formatTextToParagraphs(msg.content)}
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
                <div className="max-w-[80%] p-6 rounded-2xl rounded-bl-none bg-white border border-gray-200 shadow-sm">
                  <div className="prose prose-lg max-w-none text-gray-800 leading-relaxed">
                    {formatTextToParagraphs(typing.visible)}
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
                        <span>Rate Response</span>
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
        {showQuestionnaire && (
          <div className="mt-4 pt-4 border-t border-gray-200 shrink-0 animate-in fade-in slide-in-from-bottom-8 duration-500 max-h-[50vh] overflow-y-auto">
            <Questionnaire
              trialId={current.id}
              startedAt={typing.startedAt ?? 0}
              finishedReadingAt={questionnaireStartTime ?? 0}
              onSubmit={handleSubmitQuestionnaire}
            />
          </div>
        )}
      </div>
    </div>
  );
};
