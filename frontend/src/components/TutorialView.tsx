import React, { useState } from 'react';
import { GazeOverlay } from './GazeOverlay';

interface Props {
    onComplete: () => void;
}

export const TutorialView: React.FC<Props> = ({ onComplete }) => {
    const [step, setStep] = useState<number>(0);

    /* Dummy Data - NOT from Question Bank */
    const dummyTopic = "What is the capital of France and what is it famous for?";
    const dummyResponse = "The capital of France is Paris. It is famous for its iconic landmarks such as the Eiffel Tower, the Louvre Museum, and Notre-Dame Cathedral. Paris is also known for its cafe culture, fashion, and cuisine.";

    return (
        <div className="h-screen flex flex-col max-w-4xl mx-auto px-4 py-4 overflow-hidden relative">
            {/* Visual Gaze Overlay (Dummy) */}
            <GazeOverlay enabled={false} />

            {/* Header */}
            <div className="flex items-center justify-between mb-4 shrink-0 opacity-50">
                <h1 className="text-xl font-bold text-gray-800">Tutorial Mode</h1>
                <div className="text-sm text-gray-500">Example Trial</div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-h-0 relative">

                {/* Chat Area */}
                <div className="flex-1 overflow-y-auto pr-2 space-y-6 pb-20">

                    {/* User Question */}
                    <div className={`flex justify-end transition-opacity duration-300 ${step >= 0 ? 'opacity-100' : 'opacity-0'}`}>
                        <div className="chat-bubble-user">
                            <p className="text-lg">{dummyTopic}</p>
                            {/* Highlight Ring for Step 0 */}
                            {step === 0 && (
                                <div className="absolute inset-0 border-4 border-yellow-400 rounded-2xl animate-pulse pointer-events-none" />
                            )}
                        </div>
                    </div>

                    {/* AI Response */}
                    <div className={`flex justify-start transition-opacity duration-300 ${step >= 0 ? 'opacity-100' : 'opacity-0'}`}>
                        <div className="chat-bubble-ai">
                            <div className="prose prose-lg max-w-none text-gray-800 leading-relaxed">
                                <p>{dummyResponse}</p>
                            </div>
                            {/* Highlight Ring for Step 1 */}
                            {step === 1 && (
                                <div className="absolute inset-0 border-4 border-yellow-400 rounded-2xl animate-pulse pointer-events-none" />
                            )}

                            {/* Rate Button */}
                            <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
                                <button
                                    disabled={step < 2}
                                    className="btn-rate"
                                >
                                    <span>Next Trial</span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Dummy Questionnaire - Visible only at Step 3 */}


                </div>

                {/* Tutorial Overlay Card */}
                <div className={`absolute left-1/2 transform -translate-x-1/2 w-full max-w-2xl transition-all duration-500 bottom-8`}>
                    <div className="tutorial-overlay">
                        <div className="flex items-start gap-4">
                            <div className="bg-yellow-500 text-black font-bold rounded-full w-8 h-8 flex items-center justify-center shrink-0">
                                {step + 1}
                            </div>
                            <div className="flex-1">
                                <h3 className="text-xl font-bold mb-2 text-yellow-400">
                                    {step === 0 && "1. The Topic & Question"}
                                    {step === 1 && "2. The AI Response"}
                                </h3>
                                <p className="text-gray-200 text-lg leading-relaxed">
                                    {step === 0 && "This shows the topic you selected. The question is generated based on this topic."}
                                    {step === 1 && "The AI will generate an answer. Read it carefully! Some answers may contain made up information."}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    if (step < 1) setStep(step + 1);
                                    else onComplete();
                                }}
                                className="px-6 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg transition-colors"
                            >
                                {step < 1 ? "Next Step →" : "Start Selection Flow"}
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div >
    );
};
