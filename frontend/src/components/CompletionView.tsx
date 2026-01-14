import React from 'react';

export const CompletionView: React.FC = () => {
    return (
        <div className="fixed inset-0 w-screen h-screen flex flex-col justify-center items-center text-center animate-in fade-in zoom-in duration-500 bg-gradient-to-br from-[#1e3a8a] to-[#1e40af] overflow-hidden">
            <div className="bg-white/10 backdrop-blur-md p-12 rounded-3xl shadow-2xl border border-white/20 text-white max-w-2xl mx-6 relative">
                <div className="absolute -top-10 left-1/2 transform -translate-x-1/2">
                    <div className="text-8xl animate-bounce drop-shadow-lg">🎉</div>
                </div>

                <h1 className="text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-md mt-8">
                    Hooray! <br />All Finished!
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
