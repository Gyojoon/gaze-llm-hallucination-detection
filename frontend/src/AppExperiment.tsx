import { useEffect, useState } from 'react';
import { IntroView } from './components/IntroView';
import { TopicSelectionView } from './components/TopicSelectionView';
import { PostExperimentView } from './components/PostExperimentView';
import { CompletionView } from './components/CompletionView';
import { ExperimentRunner } from './components/ExperimentRunner';
import { ConnectionStatus } from './components/ConnectionStatus';
import type { Demographics, TrialItem, PostSurvey } from './types.experiment';
import { getTrialsForParticipant } from './lib/latinSquare.experiment';
import { createSession, endSession } from './api/session';
import { submitDemographics, submitTopicSelection, submitPostSurvey } from './api/experiment';
import { debug } from './lib/logger';

function App() {
  // Always use project flow by default
  const [step, setStep] = useState<'intro' | 'topics' | 'experiment' | 'post' | 'completed'>('intro');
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
      }
    })();
  }, [participantId]);

  const handleDemographicsComplete = async (d: Demographics) => {
    if (sessionId) {
      try {
        debug('Submitting demographics for session:', sessionId);
        debug('Demographics data:', d);
        await submitDemographics(sessionId, d as unknown as Record<string, unknown>);
        debug('Demographics saved successfully');
      } catch (e) {
        console.error('Failed to save demographics:', e);
        const errorMsg = e instanceof Error ? e.message : String(e);
        alert(`Failed to save demographics: ${errorMsg}`);
      }
    } else {
      console.error('No session ID available when saving demographics');
      alert('Session not ready. Please wait and try again.');
    }
    setStep('topics');
  };

  const handleTopicsConfirm = async (ids: number[]) => {
    setSelectedTopicIds(ids);
    if (sessionId) {
      try {
        debug('Submitting topic selection for session:', sessionId);
        await submitTopicSelection(sessionId, ids);
        debug('Topic selection saved successfully');
      } catch (e) {
        console.error('Failed to save topic selection:', e);
        alert('Failed to save topic selection.');
      }
    } else {
      console.error('No session ID available when saving topics');
    }
    // Generate trial order
    const generatedTrials = getTrialsForParticipant(participantId, ids);
    setTrials(generatedTrials);
    setStep('experiment');
  };

  const handleExperimentComplete = () => {
    setStep('post');
  };

  const handleSkipToNext = () => {
    if (step === 'intro') {
      setStep('topics');
    } else if (step === 'topics') {
      // Generate trials with default selection or skip
      const generatedTrials = getTrialsForParticipant(participantId, selectedTopicIds || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      setTrials(generatedTrials);
      setStep('experiment');
    } else if (step === 'post') {
      // Complete the experiment
      // Complete the experiment
      setStep('completed');
    }
  };

  const handlePostSurveySubmit = async (survey: PostSurvey) => {
    if (sessionId) {
      try {
        debug('Submitting post-survey for session:', sessionId);
        await submitPostSurvey(sessionId, survey as unknown as Record<string, unknown>);
        debug('Post-survey saved successfully');
        await endSession(sessionId);
        debug('Session ended');
        setStep('completed');
      } catch (e) {
        console.error('Failed to save post-survey or end session:', e);
        alert('Failed to submit. Please contact the researcher.');
      }
    } else {
      console.error('No session ID available when saving post-survey');
      alert('Session not found. Please contact the researcher.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <ConnectionStatus />
      {step === 'intro' && (
        <IntroView onComplete={handleDemographicsComplete} onSkip={handleSkipToNext} />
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
      {step === 'post' && (
        <PostExperimentView onSubmit={handlePostSurveySubmit} onSkip={handleSkipToNext} />
      )}
      {step === 'completed' && (
        <CompletionView />
      )}
    </div>
  );
}

export default App;
