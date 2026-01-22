import React from 'react';

export const CompletionView: React.FC = () => {
    return (
        <div className="page-container">
            <div className="glass-card">

                <h1 className="text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-md mt-8">
                    All finished!
                </h1>

                <p className="text-xl text-blue-100 mb-10 max-w-lg mx-auto leading-relaxed font-light">
                    Thank you so much for your participation.<br/> Please let the experimenter know that you are done.
                </p>
            </div>
        </div>
    );
};
