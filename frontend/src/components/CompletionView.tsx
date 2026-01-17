import React from 'react';

export const CompletionView: React.FC = () => {
    return (
        <div className="page-container">
            <div className="glass-card">\n

                <h1 className="text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-md mt-8">
                    All Finished!
                </h1>

                <p className="text-xl text-blue-100 mb-10 max-w-lg mx-auto leading-relaxed font-light">
                    Thank you so much for your participation. <br />
                    Your contribution helps us understand how humans interact with AI.
                </p>

                <div className="inline-block bg-white/20 px-6 py-3 rounded-full text-sm font-semibold tracking-wide uppercase border border-white/30">
                    You may now close this tab
                </div>
            </div>
        </div>
    );
};
