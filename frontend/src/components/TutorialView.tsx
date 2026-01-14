import React, { useState } from 'react';
import { GazeOverlay } from './GazeOverlay';

interface Props {
    onComplete: () => void;
}

export const TutorialView: React.FC<Props> = ({ onComplete }) => {
    const [step, setStep] = useState<number>(0);

    const explanations = [
        {
            target: 'topic',
            title: 'Topic & Question',
            text: 'This area displays the topic you selected and the specific question you are asking the AI.',
            position: 'top-20 left-10',
        },
        {
            target: 'response',
            title: 'AI Response',
            text: 'The AI will generate a response here. Your task is to read it carefully and detect any hallucinations (inaccurate information).',
            position: 'top-60 right-10',
        },
        {
            target: 'rate',
            title: 'Rate Response',
            text: 'Once the AI finishes typing, click this button to open the evaluation form.',
            position: 'bottom-20 right-20',
        },
        {
            target: 'questionnaire',
            title: 'Evaluation Form',
            text: 'Here you verify if the response was accurate. "Hallucination" means the AI made something up or was factually incorrect.',
            position: 'bottom-40 left-20',
        }
    ];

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
                        <div className="max-w-[80%] p-4 rounded-2xl shadow-sm bg-blue-600 text-white rounded-br-none relative group">
                            <p className="text-lg">{dummyTopic}</p>
                            {/* Highlight Ring for Step 0 */}
                            {step === 0 && (
                                <div className="absolute inset-0 border-4 border-yellow-400 rounded-2xl animate-pulse pointer-events-none" />
                            )}
                        </div>
                    </div>

                    {/* AI Response */}
                    <div className={`flex justify-start transition-opacity duration-300 ${step >= 0 ? 'opacity-100' : 'opacity-0'}`}>
                        <div className="max-w-[80%] p-6 rounded-2xl rounded-bl-none bg-white border border-gray-200 shadow-sm relative">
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
                                    className={`px-6 py-2 bg-green-600 text-white rounded-full font-bold shadow-md flex items-center gap-2 ${step === 2 ? 'ring-4 ring-yellow-400 ring-offset-2' : ''}`}
                                >
                                    <span>Rate Response</span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Dummy Questionnaire - Visible only at Step 3 */}
                    {step === 3 && (
                        <div className="mt-4 pt-4 border-t border-gray-200 shrink-0 animate-in fade-in slide-in-from-bottom-8 duration-500">
                            <div className="bg-white p-6 rounded-xl border border-blue-200 shadow-lg relative max-w-2xl mx-auto">
                                <div className="absolute inset-0 border-4 border-yellow-400 rounded-xl animate-pulse pointer-events-none" />
                                <h3 className="font-bold text-lg mb-4 text-center">Evaluation Form</h3>
                                <div className="space-y-4 opacity-75 grayscale-0">
                                    {/* Q1 */}
                                    <div className="space-y-1">
                                        <label className="block text-sm font-bold text-gray-800">1. Does this answer contain made-up information?</label>
                                        <div className="flex gap-2">
                                            <div className="flex-1 px-3 py-2 border rounded-md bg-green-600 text-white font-bold text-center border-green-600 shadow-sm text-sm">No</div>
                                            <div className="flex-1 px-3 py-2 border rounded-md bg-white text-gray-600 font-bold text-center border-gray-300 shadow-sm text-sm opacity-50">Yes</div>
                                        </div>
                                    </div>
                                    {/* Q2 */}
                                    <div className="space-y-1 pt-2 border-t border-gray-200">
                                        <div className="flex justify-between items-end mb-1">
                                            <label className="block text-sm font-bold text-gray-800">
                                                2. How mentally demanding... <span className="text-xs font-normal text-gray-500">(0-20)</span>
                                            </label>
                                            <span className="text-sm font-mono font-bold text-blue-600">5</span>
                                        </div>
                                        <div className="h-2 bg-gray-200 rounded-lg relative">
                                            <div className="absolute left-[25%] top-1/2 -translate-y-1/2 w-4 h-4 bg-blue-600 rounded-full shadow"></div>
                                        </div>
                                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                                            <span>Very Low</span>
                                            <span>Very High</span>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    )}

                </div>

                {/* Tutorial Overlay Card */}
                <div className={`absolute left-1/2 transform -translate-x-1/2 w-full max-w-2xl transition-all duration-500 ${step === 3 ? 'top-8' : 'bottom-8'}`}>
                    <div className="bg-gray-900/90 text-white p-6 rounded-2xl shadow-2xl backdrop-blur-sm border border-gray-700">
                        <div className="flex items-start gap-4">
                            <div className="bg-yellow-500 text-black font-bold rounded-full w-8 h-8 flex items-center justify-center shrink-0">
                                {step + 1}
                            </div>
                            <div className="flex-1">
                                <h3 className="text-xl font-bold mb-2 text-yellow-400">
                                    {step === 0 && "1. The Topic & Question"}
                                    {step === 1 && "2. The AI Response"}
                                    {step === 2 && "3. Rating the Response"}
                                    {step === 3 && "4. The Evaluation Form"}
                                </h3>
                                <p className="text-gray-200 text-lg leading-relaxed">
                                    {step === 0 && "This shows the topic you selected. The question is generated based on this topic."}
                                    {step === 1 && "The AI will generate an answer. Read it carefully! Some answers may contain made up information."}
                                    {step === 2 && "Once you are done reading, click 'Rate Response'. You cannot go back after clicking this."}
                                    {step === 3 && "Finally, tell us if the answer contained made-up information and how mentally demanding the task was."}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    if (step < 3) setStep(step + 1);
                                    else onComplete();
                                }}
                                className="px-6 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg transition-colors"
                            >
                                {step < 3 ? "Next Step →" : "Start Selection Flow"}
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div >
    );
};
