import { useEffect, useState } from 'react';
import { IntroView, type ConsentPayload } from './components/IntroView';
import { TutorialView } from './components/TutorialView';
import { TopicSelectionView } from './components/TopicSelectionView';
import { CompletionView } from './components/CompletionView';
import { ExperimentRunner } from './components/ExperimentRunner';
import { ConnectionStatus } from './components/ConnectionStatus';
import type { TrialItem } from './types.experiment';
import { getTrialsForParticipant } from './lib/latinSquare.experiment';
import { createSession, endSession } from './api/session';
import { submitConsent, submitTopicSelection } from './api/experiment';
import { debug } from './lib/logger';

function App() {
  // Always use project flow by default
  const [step, setStep] = useState<'intro' | 'tutorial' | 'topics' | 'experiment' | 'completed'>('intro');
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[] | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [trials, setTrials] = useState<TrialItem[]>([]);


  const [participantId] = useState<string>(() => {
    // Keep participantId stable for a single participant run within the same tab.
    // sessionStorage resets when the tab is closed, so the next participant gets a new id.
    const key = 'gazeStudy.participantId';
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const generated = `P-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem(key, generated);
    return generated;
  });


  // Create session on mount
  useEffect(() => {
    (async () => {
      try {
        const session = await createSession(participantId, { source: 'project_flow', mode: 'experiment' });
        setSessionId(session.id);
        debug('Session created:', session.id);
      } catch (e) {
        console.error('Failed to create session:', e);
        // Fallback for frontend-only verification (mock session)
        if (import.meta.env.DEV) {
          console.warn('Backend unavailable. Using mock session ID for frontend validation.');
          setSessionId(99999);
        }
      }
    })();
  }, [participantId]);

  const handleIntroComplete = async (payload: ConsentPayload) => {
    let activeSessionId = sessionId;

    // In real experiment mode, we want consent stored server-side.
    // In DEV fallback mode, allow progressing without backend.
    // Retry session creation if it failed on mount (e.g. backend cold start or network glitch)
    if (!activeSessionId || activeSessionId === 99999) {
      if (import.meta.env.DEV) {
        console.warn('No backend session available; skipping consent submission (DEV fallback).');
        setStep('tutorial');
        return;
      }

      try {
        console.log('Session missing. Retrying creation...');
        const session = await createSession(participantId, { source: 'project_flow_retry', mode: 'experiment' });
        setSessionId(session.id);
        activeSessionId = session.id;
        debug('Session recovered successfully:', session.id);
      } catch (e) {
        console.error('Failed to recover session:', e);
        alert('Could not establish a session with the server. Please check your connection or try again in a minute (the server might be waking up).');
        return;
      }
    }

    try {
      const { futureShare, ...consentFlags } = payload.consent;
      await submitConsent(activeSessionId!, consentFlags, futureShare, payload.consentDate, payload.signature);
      debug('Consent saved successfully');
      setStep('tutorial');
    } catch (e) {
      console.error('Failed to submit consent:', e);
      alert('Failed to save consent. Please ensure the backend server is running and try again.');
    }
  };

  const handleTutorialComplete = () => {
    setStep('topics');
  };

  const handleTopicsConfirm = async (ids: number[]) => {
    setSelectedTopicIds(ids);

    let activeSessionId = sessionId;

    // Retry session creation if we are in fallback mode
    if (activeSessionId === 99999 || !activeSessionId) {
      try {
        console.log('Backend might have been offline on load. Retrying session creation...');
        const session = await createSession(participantId, { source: 'project_flow_retry', mode: 'experiment' });
        activeSessionId = session.id;
        setSessionId(session.id);
        debug('Session recovered successfully:', session.id);
      } catch (e) {
        console.error('Failed to recover session on retry:', e);
      }
    }

    if (activeSessionId) {
      try {
        debug('Submitting topic selection for session:', activeSessionId);
        await submitTopicSelection(activeSessionId, ids);
        debug('Topic selection saved successfully');
      } catch (e) {
        console.error('Failed to save topic selection:', e);
        alert('Failed to save topic selection. Please ensure the backend server is running and try again.');
        return;
      }
    } else {
      console.error('No session ID available when saving topics');
      alert('Could not establish a session with the server. Please check your connection.');
      return;
    }
    // Generate trial order
    const generatedTrials = getTrialsForParticipant(participantId, ids);
    setTrials(generatedTrials);
    setStep('experiment');
  };

  const handleExperimentComplete = async () => {
    // End the session when experiment is complete
    if (sessionId) {
      try {
        await endSession(sessionId);
        debug('Session ended');
      } catch (e) {
        console.error('Failed to end session:', e);
      }
    }
    setStep('completed');
  };

  const handleSkipToNext = () => {
    if (step === 'intro') {
      setStep('tutorial');
    } else if (step === 'tutorial') {
      setStep('topics');
    } else if (step === 'topics') {
      // Generate trials with default selection or skip
      const generatedTrials = getTrialsForParticipant(participantId, selectedTopicIds || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      setTrials(generatedTrials);
      setStep('experiment');
    }
  };

  const [showGazeDot, setShowGazeDot] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <ConnectionStatus
        showGazeDot={showGazeDot}
        onToggleGaze={step === 'experiment' ? () => setShowGazeDot(!showGazeDot) : undefined}
      />
      {step === 'intro' && (
        <IntroView onComplete={handleIntroComplete} onSkip={handleSkipToNext} />
      )}
      {step === 'tutorial' && (
        <TutorialView onComplete={handleTutorialComplete} />
      )}
      {step === 'topics' && (
        <TopicSelectionView onConfirm={handleTopicsConfirm} onSkip={handleSkipToNext} />
      )}
      {step === 'experiment' && sessionId && trials.length > 0 && (
        <ExperimentRunner
          sessionId={sessionId}
          trials={trials}
          onComplete={handleExperimentComplete}
          showGazeDot={showGazeDot}
        />
      )}

      {step === 'completed' && (
        <CompletionView participantId={participantId} />
      )}
    </div>
  );
}

export default App;
