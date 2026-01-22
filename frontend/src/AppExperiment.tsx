import { useEffect, useState } from 'react';
import { IntroView } from './components/IntroView';
import { TutorialView } from './components/TutorialView';
import { TopicSelectionView } from './components/TopicSelectionView';
import { CompletionView } from './components/CompletionView';
import { ExperimentRunner } from './components/ExperimentRunner';
import { ConnectionStatus } from './components/ConnectionStatus';
import type { TrialItem } from './types.experiment';
import { getTrialsForParticipant } from './lib/latinSquare.experiment';
import { createSession, endSession } from './api/session';
import { submitTopicSelection } from './api/experiment';
import { debug } from './lib/logger';

function App() {
  // Always use project flow by default
  const [step, setStep] = useState<'intro' | 'tutorial' | 'topics' | 'experiment' | 'completed'>('intro');
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[] | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [trials, setTrials] = useState<TrialItem[]>([]);
  const [participantId] = useState<string>(() => `P-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);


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

  const handleIntroComplete = async () => {
    setStep('tutorial');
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
        return; // Don't proceed to experiment if save fails? 
        // Actually, maybe we should let them proceed if it's just topic selection saving failure?
        // But for this experiment, data integrity is key. Let's block or at least warn.
        // The user complained about the error, so preventing the error is the goal. 
        // If it still fails, the alert is shown.
        // If I return here, they stay on the screen and can try again.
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

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <ConnectionStatus />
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
        />
      )}

      {step === 'completed' && (
        <CompletionView />
      )}
    </div>
  );
}

export default App;
