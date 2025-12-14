import React from 'react';

export const CompletionView: React.FC = () => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 flex items-center justify-center p-4">
            <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl p-12 text-center animate-in fade-in zoom-in duration-500">
                <div className="mb-8 flex justify-center">
                    <div className="p-4 bg-green-100 rounded-full">
                        <svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>

                <h1 className="text-4xl font-bold text-gray-900 mb-6">Experiment Complete</h1>

                <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                    Thank you for your participation! Your data has been successfully recorded. Please remain seated and notify the experiment leader that you have finished.
                </p>
            </div>
        </div>
    );
};
