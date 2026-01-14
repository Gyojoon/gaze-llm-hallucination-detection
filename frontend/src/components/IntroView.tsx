import React, { useState, useRef } from 'react';
import { PrivacyConsent } from '../types.experiment';

interface Props {
    onComplete: (data: PrivacyConsent) => void;
    onSkip: () => void;
}

export const IntroView: React.FC<Props> = ({ onComplete }) => {
    const [step, setStep] = useState<'welcome' | 'privacy'>('welcome');
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

    // Form state
    const [checks, setChecks] = useState({
        minAge: false,
        readInfo: false,
        voluntary: false,
        eyeTracking: false,
        demographics: false, // User acknowledges we collect it (later)
        response: false,
        anonymized: false,
        agree: false,
        futureShare: false, // Optional
    });

    const [signature, setSignature] = useState('');
    const [consentDate] = useState(new Date().toLocaleDateString('de-DE')); // e.g. 27.12.2025

    const handleScroll = () => {
        if (scrollContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
            // Allow some tolerance (20px)
            if (scrollHeight - scrollTop - clientHeight < 20) {
                setHasScrolledToBottom(true);
            }
        }
    };

    const isFormValid =
        checks.minAge &&
        checks.readInfo &&
        checks.voluntary &&
        checks.eyeTracking &&
        checks.demographics &&
        checks.response &&
        checks.anonymized &&
        checks.agree &&
        signature.trim().length > 0;

    const handleSubmit = () => {
        if (isFormValid) {
            onComplete({
                privacyConsent: true,
                shareDataConsent: checks.futureShare,
                signature: signature,
                consentDate: new Date().toISOString()
            });
        }
    };

    // Welcome Screen
    if (step === 'welcome') {
        return (
            <div className="fixed inset-0 w-screen h-screen flex flex-col justify-center items-center text-center animate-in fade-in zoom-in duration-500 bg-gradient-to-br from-[#1e3a8a] to-[#1e40af] overflow-hidden">
                <div className="bg-white/10 backdrop-blur-md p-12 rounded-3xl shadow-2xl border border-white/20 text-white max-w-4xl mx-6">
                    <div className="mb-8 relative inline-block">
                        <div className="absolute inset-0 bg-blue-400 blur-2xl rounded-full opacity-30 animate-pulse"></div>
                        <span className="relative text-8xl drop-shadow-lg">👁️</span>
                    </div>
                    <h1 className="text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-md">
                        Gaze & LLM
                    </h1>
                    <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto leading-relaxed font-light">
                        We are conducting a research experiment to observe how people read and
                        interact with AI-generated content. We will be tracking your <strong className="text-white font-bold">eye movements</strong>.
                    </p>
                    <button
                        onClick={() => setStep('privacy')}
                        className="px-10 py-4 bg-white text-blue-900 border-2 border-transparent hover:border-blue-200 hover:bg-blue-50 text-lg font-bold rounded-full transition-all shadow-xl hover:transform hover:scale-105 hover:shadow-2xl"
                    >
                        Start Experiment
                    </button>
                </div>
            </div>
        );
    }

    // Privacy Consent Screen
    return (
        <div className="fixed inset-0 w-screen h-screen bg-gradient-to-br from-[#1e3a8a] to-[#1e40af] overflow-y-auto py-8 text-left">
            <div className="max-w-3xl mx-auto px-6 pb-12">
                <div className="bg-white rounded-2xl shadow-2xl p-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-3xl font-bold text-gray-900">Consent Statement</h2>
                    </div>

                    {/* Scrollable Legal Text Container */}
                    <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden flex flex-col" style={{ height: '400px' }}>
                        <div className="p-4 bg-gray-100 border-b border-gray-200">
                            <p className="text-sm font-semibold text-gray-700">Please read the following information carefully. Scroll to the bottom to proceed.</p>
                        </div>

                        <div
                            ref={scrollContainerRef}
                            onScroll={handleScroll}
                            className="flex-1 overflow-y-auto p-6 text-gray-700 text-sm leading-relaxed space-y-8"
                        >
                            {/* Header / Intro */}
                            <div>
                                <h3 className="font-bold text-lg text-gray-900 mb-2">Study Purpose</h3>
                                <p>This research investigates how individuals read, process, and evaluate AI-generated content through analysis of eye movement patterns and cognitive assessments.</p>
                            </div>

                            {/* Data Collection Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 text-indigo-900 font-bold text-lg">
                                    <div className="p-2 bg-indigo-100 rounded-lg">📄</div>
                                    <h3>Data Collection</h3>
                                </div>
                                <p className="text-gray-600">The following data will be collected:</p>
                                <div className="grid md:grid-cols-2 gap-3">
                                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-start gap-2 shadow-sm">
                                        <span className="text-green-500 font-bold">✓</span>
                                        <span>Demographic information</span>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-start gap-2 shadow-sm">
                                        <span className="text-green-500 font-bold">✓</span>
                                        <span>Eye-tracking data (fixation points, saccades, pupil dilation)</span>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-start gap-2 shadow-sm">
                                        <span className="text-green-500 font-bold">✓</span>
                                        <span>Response data (trustworthiness, confidence, accuracy)</span>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-start gap-2 shadow-sm">
                                        <span className="text-green-500 font-bold">✓</span>
                                        <span>Timestamp and session metadata</span>
                                    </div>
                                </div>
                            </div>

                            {/* Data Usage Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 text-green-900 font-bold text-lg">
                                    <div className="p-2 bg-green-100 rounded-lg">🔒</div>
                                    <h3>Data Usage & Privacy Protection</h3>
                                </div>
                                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-blue-900">
                                    <p>
                                        Your data will be <strong>anonymized</strong>, stored securely, used only for academic research, and analyzed in aggregate form.
                                        It will <strong>NOT</strong> be sold, used for other purposes, or linked to your personal identity.
                                    </p>
                                </div>
                                {/* Detailed T&C text included here for scrolling requirement */}
                                <div className="text-xs text-gray-500 space-y-2 mt-4 pl-2 border-l-2 border-gray-100">
                                    <p>We will collect personal data such as age, gender, eye color, and race. Such data is very important as eye-tracking data accuracy could depend on the facial features and eye color. In addition, we will be collecting eye-tracking data from the lFI sensor, and by using machine learning models we may identify patterns within the eye-tracking data that correlate with demographic factors.</p>
                                    <p>All data by which you could be directly identified is replaced by an identification code (pseudonymized). The data will be stored at the Human-Centered Technologies for Learning, Department of Social Sciences and Technologie.</p>
                                    <p>We only transfer personal data to third parties if you have consented to the transfer or if a law permits the transfer.</p>
                                </div>
                            </div>

                            {/* Your Rights Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 text-orange-900 font-bold text-lg">
                                    <div className="p-2 bg-orange-100 rounded-lg">⚖️</div>
                                    <h3>Your Rights</h3>
                                </div>
                                <p>
                                    You have the right to withdraw from the study at any time before completion.
                                    However, please note that <strong>once the experiment has started and data collection begins, your data is processed anonymously and cannot be isolated, retrieved, or deleted</strong> as there is no way to link the data back to your personal identity.
                                </p>
                            </div>
                        </div>

                        {!hasScrolledToBottom && (
                            <div className="bg-yellow-50 p-2 text-center text-xs text-yellow-800 border-t border-yellow-100 animate-pulse">
                                ▼ Please scroll to the bottom to enable the form ▼
                            </div>
                        )}
                    </div>

                    {/* Consent Checkboxes */}
                    <div className={`mt-8 space-y-4 px-2 transition-opacity duration-500 ${hasScrolledToBottom ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                        <div className="flex justify-end mb-2">
                            <button
                                onClick={() => setChecks(prev => ({ ...prev, minAge: true, readInfo: true, voluntary: true, eyeTracking: true, demographics: true, response: true, anonymized: true, agree: true }))}
                                className="text-blue-600 font-semibold hover:text-blue-800 text-sm"
                                disabled={!hasScrolledToBottom}
                            >
                                Select All
                            </button>
                        </div>
                        {[
                            { id: 'minAge', label: 'I confirm that I am at least 18 years old' },
                            { id: 'readInfo', label: 'I have read and understood the study information provided above' },
                            { id: 'voluntary', label: 'I understand that my participation is voluntary and I can withdraw at any time' },
                            { id: 'eyeTracking', label: 'I consent to the collection and use of my eye-tracking data as described' },
                            { id: 'demographics', label: 'I consent to the collection and use of my demographic information as described' },
                            { id: 'response', label: 'I consent to the collection and use of my response data as described' },
                            { id: 'anonymized', label: 'I understand that my data will be anonymized and used for academic research purposes' },
                            { id: 'agree', label: 'I agree to participate in this study' },
                        ].map((item) => (
                            <label key={item.id} className="flex items-start gap-3 cursor-pointer group">
                                <div className="relative flex items-center pt-1">
                                    <input
                                        type="checkbox"
                                        checked={(checks as any)[item.id]}
                                        onChange={(e) => setChecks({ ...checks, [item.id]: e.target.checked })}
                                        className="peer h-5 w-5 border-2 border-gray-300 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                                    />
                                </div>
                                <span className="text-gray-700 text-sm font-medium group-hover:text-gray-900 select-none leading-tight">{item.label}</span>
                            </label>
                        ))}

                        <div className="border-t pt-6 mt-6">
                            <h3 className="font-bold text-lg mb-4">Optional Additional Consent</h3>
                            <label className="flex items-start gap-3 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={checks.futureShare}
                                    onChange={(e) => setChecks({ ...checks, futureShare: e.target.checked })}
                                    className="mt-1 h-5 w-5 border-gray-300 rounded text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-gray-700 text-sm group-hover:text-gray-900 select-none">
                                    I consent to having my anonymized data shared with other researchers for future academic studies
                                </span>
                            </label>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6 pt-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Participant Signature</label>
                                <input
                                    type="text"
                                    placeholder="Type your full name"
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                                    value={signature}
                                    onChange={e => setSignature(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Date</label>
                                <div className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 flex justify-between items-center">
                                    <span>{consentDate}</span>
                                    <span>📅</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-10 mb-2">
                        <button
                            onClick={handleSubmit}
                            disabled={!isFormValid || !hasScrolledToBottom}
                            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transform transition hover:scale-[1.01] active:scale-[0.99]"
                        >
                            Continue to Tutorial
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
