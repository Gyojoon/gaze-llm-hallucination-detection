import { useState } from 'react';
import AppExperiment from './AppExperiment';
import AppVerification from './AppVerification';

type AppMode = 'experiment' | 'verification';

function App() {
  const [mode, setMode] = useState<AppMode>('experiment');

  if (mode === 'verification') {
    return <AppVerification />;
  }

  if (mode === 'experiment') {
    return <AppExperiment />;
  }

  // Launcher screen (shown if mode is null)
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-8">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl p-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2 text-center">
          Gaze-Based LLM Hallucination Detection
        </h1>
        <p className="text-gray-600 text-center mb-8">Choose which application to run:</p>
        
        <div className="grid md:grid-cols-2 gap-6">
          {/* Experiment App */}
          <button
            onClick={() => setMode('experiment')}
            className="group relative bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl p-8 shadow-lg hover:shadow-xl transition-all duration-200 text-left"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center text-2xl">
                🧪
              </div>
              <span className="text-xs bg-white/20 px-3 py-1 rounded-full">NEW</span>
            </div>
            <h2 className="text-2xl font-bold mb-2">Experiment UI</h2>
            <p className="text-blue-100 text-sm leading-relaxed">
              Trial-based hallucination study with 24 pre-generated answers, 
              typing animation, questionnaire (Q1-Q3), and Latin-square ordering.
            </p>
            <div className="mt-4 text-xs text-blue-200">
              Features: Multi-trial flow • Questionnaire • Session tracking
            </div>
          </button>

          {/* Verification App */}
          <button
            onClick={() => setMode('verification')}
            className="group relative bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl p-8 shadow-lg hover:shadow-xl transition-all duration-200 text-left"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center text-2xl">
                ✓
              </div>
              <span className="text-xs bg-white/20 px-3 py-1 rounded-full">ORIGINAL</span>
            </div>
            <h2 className="text-2xl font-bold mb-2">Verification UI</h2>
            <p className="text-purple-100 text-sm leading-relaxed">
              Live LLM text generation with automatic fact-checking, 
              dwell-based verification, and evidence panel for source citations.
            </p>
            <div className="mt-4 text-xs text-purple-200">
              Features: LLM generation • Fact-checking • Gaze verification
            </div>
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-600 text-center">
            Both apps share the same backend and database. 
            <button 
              onClick={() => window.location.reload()} 
              className="ml-2 text-blue-600 hover:text-blue-800 underline"
            >
              Refresh to switch apps
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
