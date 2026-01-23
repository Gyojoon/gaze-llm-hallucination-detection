import React from 'react';

interface Props {
    participantId: string;
}

export const CompletionView: React.FC<Props> = ({ participantId }) => {
    const buildPostQuestionnaireUrl = () => {
        const baseUrl = (import.meta.env.VITE_POST_QUESTIONNAIRE_URL as string | undefined)
            ?? 'https://docs.google.com/forms';

        // Option A: URL template contains {participantId}
        if (baseUrl.includes('{participantId}')) {
            return baseUrl.replace('{participantId}', encodeURIComponent(participantId));
        }

        // Option B: specify the Google Forms entry id (numeric part of entry.<id>)
        // Example: VITE_POST_QUESTIONNAIRE_PARTICIPANT_ENTRY=1234567890
        const entryId = (import.meta.env.VITE_POST_QUESTIONNAIRE_PARTICIPANT_ENTRY as string | undefined);
        if (!entryId) return baseUrl;

        try {
            const url = new URL(baseUrl);
            // Preserve existing params; add the participant prefill
            url.searchParams.set(`entry.${entryId}`, participantId);
            // Optional hint used by Google Forms prefill pages
            if (!url.searchParams.get('usp')) {
                url.searchParams.set('usp', 'pp_url');
            }
            return url.toString();
        } catch {
            // If URL parsing fails (shouldn't for normal Google Form URLs), fall back.
            return baseUrl;
        }
    };

    const postQuestionnaireUrl = buildPostQuestionnaireUrl();

    const handleCopy = () => {
        navigator.clipboard.writeText(participantId);
        const btn = document.getElementById('copy-btn');
        if (btn) {
            btn.innerText = 'Copied!';
            setTimeout(() => {
                btn.innerText = 'Copy';
            }, 2000);
        }
    };

    return (
        <div className="page-container">
            <div className="glass-card">

                <h1 className="text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-md mt-8">
                    Well done!
                </h1>

                <p className="text-xl text-blue-100 mb-8 max-w-lg mx-auto leading-relaxed font-light">
                    Thank you so much for your participation.<br />
                    Please copy your Participant ID below and paste it into the Google Form.
                </p>

                {/* Participant ID Section */}
                <div className="bg-white/10 rounded-lg p-6 mb-10 max-w-md mx-auto backdrop-blur-sm border border-white/20">
                    <p className="text-sm text-blue-200 uppercase tracking-widest font-semibold mb-2">Your Participant ID</p>
                    <div className="flex items-center justify-center gap-3 bg-black/20 rounded p-3">
                        <code className="text-xl font-mono text-white tracking-wide">{participantId}</code>
                        <button
                            id="copy-btn"
                            onClick={handleCopy}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-3 py-1.5 rounded transition-colors shadow-sm"
                            title="Copy to clipboard"
                        >
                            Copy
                        </button>
                    </div>
                </div>

                <p className="text-lg text-blue-100 mb-6">
                    Then click the button to open the form:
                </p>

                <a
                    href={postQuestionnaireUrl}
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
