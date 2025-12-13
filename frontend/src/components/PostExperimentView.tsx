import React, { useState } from 'react';
import { PostSurvey } from '../types.experiment';

interface Props {
    onSubmit: (survey: PostSurvey) => void;
    onSkip?: () => void;
}

export const PostExperimentView: React.FC<Props> = ({ onSubmit, onSkip }) => {
    const [survey, setSurvey] = useState<PostSurvey>({
        instructionClarity: '',
        equipmentComfort: '',
        taskFlow: '',
        taskConfidence: '',
        cognitiveLoad: '',
        comments: ''
    });

    const handleChange = (field: keyof PostSurvey, value: string) => {
        setSurvey(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = () => {
        onSubmit(survey);
    };

    const likertOptions = [
        "Strongly disagree",
        "Disagree",
        "Neither agree nor disagree",
        "Agree",
        "Strongly agree"
    ];

    const cognitiveOptions = [
        "Not demanding at all",
        "Slightly demanding",
        "Moderately demanding",
        "Very demanding",
        "Extremely demanding"
    ];

    const renderLikertQuestion = (field: keyof PostSurvey, question: string, options: string[]) => (
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <label className="block text-lg font-medium text-gray-800 mb-4">{question}</label>
            <div className="space-y-3">
                {options.map((opt) => (
                    <label key={opt} className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${survey[field] === opt
                        ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                        : 'hover:bg-gray-50 border-gray-200'
                        }`}>
                        <input
                            type="radio"
                            name={field}
                            value={opt}
                            checked={survey[field] === opt}
                            onChange={() => handleChange(field, opt)}
                            className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <span className="ml-3 text-gray-700">{opt}</span>
                    </label>
                ))}
            </div>
        </div>
    );

    const isValid = survey.instructionClarity && survey.equipmentComfort && survey.taskFlow && survey.taskConfidence && survey.cognitiveLoad;

    return (
        <div className="max-w-3xl mx-auto px-6 py-12 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex items-center justify-between mb-8">
                <div className="flex-1 text-center">
                    <h1 className="text-3xl font-bold text-gray-800">Post-Experiment Feedback</h1>
                </div>
                {onSkip && (
                    <button
                        onClick={onSkip}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors whitespace-nowrap ml-4"
                        title="Skip post-survey"
                    >
                        Skip
                    </button>
                )}
            </div>

            <div className="space-y-8">
                {renderLikertQuestion('instructionClarity', '3a. I found the experiment instructions easy to follow.', likertOptions)}
                {renderLikertQuestion('equipmentComfort', '3b. I found the eye-tracking equipment uncomfortable or distracting.', likertOptions)}
                {renderLikertQuestion('taskFlow', '3c. The flow of the tasks felt logical and well-organized.', likertOptions)}
                {renderLikertQuestion('taskConfidence', '3d. I felt confident knowing what I had to do during the study.', likertOptions)}
                {renderLikertQuestion('cognitiveLoad', '4. How mentally demanding did you find the task of detecting inaccurate information?', cognitiveOptions)}

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <label className="block text-lg font-medium text-gray-800 mb-4">
                        5. Do you have any additional feedback or observations about the experiment? (Optional)
                    </label>
                    <textarea
                        className="w-full border border-gray-300 rounded-lg p-4 h-32 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
                        value={survey.comments}
                        onChange={e => handleChange('comments', e.target.value)}
                        placeholder="Type your feedback here..."
                    />
                </div>

                <div className="pt-6">
                    <button
                        onClick={handleSubmit}
                        disabled={!isValid}
                        className="w-full py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02]"
                    >
                        Submit & Finish
                    </button>
                </div>
            </div>
        </div>
    );
};
