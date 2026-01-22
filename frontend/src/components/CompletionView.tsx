import React from 'react';

export const CompletionView: React.FC = () => {
    return (
        <div className="page-container">
            <div className="glass-card">

                <h1 className="text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-md mt-8">
                    All finished!
                </h1>

                <p className="text-xl text-blue-100 mb-10 max-w-lg mx-auto leading-relaxed font-light">
                    Thank you so much for your participation.<br /> Please click the button below to complete the post-questionnaire.
                </p>

                <a
                    href="https://docs.google.com/forms" // TODO: Replace with your specific Google Form URL
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block bg-white text-blue-900 font-bold py-4 px-10 rounded-full shadow-lg hover:bg-blue-50 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-xl"
                >
                    Fill out Post-Questionnaire
                </a>
            </div>
        </div>
    );
};
