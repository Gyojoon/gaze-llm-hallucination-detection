import React, { useState } from 'react';
import { allTrials } from '../data/trials.experiment';

interface Props {
    onConfirm: (selectedIds: number[]) => void;
    onSkip?: () => void;
}

export const TopicSelectionView: React.FC<Props> = ({ onConfirm, onSkip }) => {
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    // Get unique questions (topics)
    const uniqueQuestions = Array.from(new Set(allTrials.map(t => t.questionId)))
        .map(id => allTrials.find(t => t.questionId === id)!)
        .sort((a, b) => a.questionId - b.questionId);

    // Core topics are from Lecture 1-3 (Questions 1-6)
    const coreTopics = uniqueQuestions.filter(q => q.questionId <= 6);
    const otherTopics = uniqueQuestions.filter(q => q.questionId > 6);

    const toggleSelection = (id: number) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(sid => sid !== id));
        } else {
            if (selectedIds.length < 12) {
                setSelectedIds([...selectedIds, id]);
            }
        }
    };

    const coreCount = selectedIds.filter(id => id <= 6).length;
    const isValid = selectedIds.length === 12 && coreCount >= 4;

    return (
        <div className="max-w-4xl mx-auto px-4 py-12 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex items-center justify-between mb-10">
                <div className="flex-1 text-center">
                    <h1 className="text-3xl font-bold text-gray-900 mb-4">Select Your Topics</h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Please select <span className="font-bold text-blue-600">12 topics</span> to discuss.
                        You must choose at least <span className="font-bold text-blue-600">4 Core Topics</span> (Lectures 1-3).
                    </p>
                </div>
                {onSkip && (
                    <button
                        onClick={onSkip}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors whitespace-nowrap ml-4"
                        title="Skip topic selection"
                    >
                        Skip
                    </button>
                )}
            </div>

            <div className="sticky top-4 z-10 bg-white/80 backdrop-blur-md p-4 rounded-2xl shadow-sm border border-gray-200 mb-8 flex justify-between items-center">
                <div className="flex gap-6 text-sm font-medium">
                    <div className={`${coreCount >= 4 ? 'text-green-600' : 'text-orange-500'}`}>
                        Core Topics: {coreCount} / 4+
                    </div>
                    <div className={`${selectedIds.length === 12 ? 'text-green-600' : 'text-gray-500'}`}>
                        Total Selected: {selectedIds.length} / 12
                    </div>
                </div>
                <button
                    onClick={() => isValid && onConfirm(selectedIds)}
                    disabled={!isValid}
                    className={`px-8 py-2 rounded-full font-bold transition-all transform ${isValid
                        ? 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 shadow-md'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                >
                    Start Experiment
                </button>
            </div>

            <div className="space-y-8">
                {/* Core Topics Section */}
                <div>
                    <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <span className="w-2 h-8 bg-yellow-400 rounded-full"></span>
                        Core Topics (Lectures 1-3)
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {coreTopics.map((q) => (
                            <button
                                key={q.questionId}
                                onClick={() => toggleSelection(q.questionId)}
                                className={`p-4 rounded-xl border-2 text-left transition-all ${selectedIds.includes(q.questionId)
                                    ? 'border-blue-500 bg-blue-50 shadow-md'
                                    : 'border-gray-100 bg-white hover:border-blue-200 hover:shadow-sm'
                                    }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-xs font-bold text-yellow-600 bg-yellow-100 px-2 py-1 rounded-md">
                                        Lecture {q.lectureId}
                                    </span>
                                    {selectedIds.includes(q.questionId) && (
                                        <span className="text-blue-600">
                                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </span>
                                    )}
                                </div>
                                <h3 className="font-semibold text-gray-800">{q.topicSummary}</h3>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Other Topics Section */}
                <div>
                    <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <span className="w-2 h-8 bg-blue-400 rounded-full"></span>
                        General Topics
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {otherTopics.map((q) => (
                            <button
                                key={q.questionId}
                                onClick={() => toggleSelection(q.questionId)}
                                className={`p-4 rounded-xl border-2 text-left transition-all ${selectedIds.includes(q.questionId)
                                    ? 'border-blue-500 bg-blue-50 shadow-md'
                                    : 'border-gray-100 bg-white hover:border-blue-200 hover:shadow-sm'
                                    }`}
                            >
                                <div className="flex justify-between items-start mb-2">

                                    {selectedIds.includes(q.questionId) && (
                                        <span className="text-blue-600">
                                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </span>
                                    )}
                                </div>
                                <h3 className="font-semibold text-gray-800">{q.topicSummary}</h3>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
