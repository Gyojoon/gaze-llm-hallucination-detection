import React, { useState } from 'react';

export type ConsentPayload = {
    consent: {
        readStudyInfo: boolean;
        minAge: boolean;
        readInfo: boolean;
        voluntary: boolean;
        eyeTracking: boolean;
        demographics: boolean;
        response: boolean;
        anonymized: boolean;
        agree: boolean;
        futureShare: boolean;
    };
    signature: string;
    consentDate: string;
};

type ConsentState = ConsentPayload['consent'];
type ConfirmationKey = Exclude<keyof ConsentState, 'futureShare'>;

interface Props {
    onComplete: (payload: ConsentPayload) => void;
    onSkip: () => void;
}

export const IntroView: React.FC<Props> = ({ onComplete }) => {
    const [step, setStep] = useState<'welcome' | 'consent'>('welcome');

    // Consolidated form state
    const [consent, setConsent] = useState({
        readStudyInfo: false,
        minAge: false,
        readInfo: false,
        voluntary: false,
        eyeTracking: false,
        demographics: false,
        response: false,
        anonymized: false,
        agree: false,
        futureShare: false,
    });

    const [signature, setSignature] = useState('');
    const consentDate = new Date().toLocaleDateString('de-DE');

    const toggleAll = () => {
        setConsent(prev => ({
            ...prev,
            readStudyInfo: true,
            minAge: true,
            readInfo: true,
            voluntary: true,
            eyeTracking: true,
            demographics: true,
            response: true,
            anonymized: true,
            agree: true,
        }));
    };

    const isFormValid =
        consent.readStudyInfo &&
        consent.minAge &&
        consent.readInfo &&
        consent.voluntary &&
        consent.eyeTracking &&
        consent.demographics &&
        consent.response &&
        consent.anonymized &&
        consent.agree &&
        signature.trim().length > 0;

    if (step === 'welcome') {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
                <div className="max-w-2xl w-full bg-white rounded-xl shadow-sm border border-gray-200 p-10 text-center">
                    <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tight">
                        Welcome to the Experiment
                    </h1>
                    <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                        We are conducting a study to observe how people read and interact with AI-generated content.
                        Your participation will help us understand human-AI interaction patterns.
                    </p>
                    <button
                        onClick={() => setStep('consent')}
                        className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-3 rounded-lg font-semibold transition-colors shadow-sm"
                    >
                        Start Information & Consent
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4">
            <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="border-b border-gray-100 p-8">
                    <h2 className="text-2xl font-bold text-gray-900">Informed Consent</h2>
                    <p className="text-gray-500 mt-2">Please review the study details below.</p>
                </div>

                <div className="p-8 space-y-8">
                    {/* Study Purpose */}
                    <section>
                        <h3 className="font-bold text-gray-900 mb-4">
                            Study Purpose
                        </h3>
                        <p className="text-gray-700 leading-relaxed text-sm">
                            This research investigates how individuals process and evaluate AI-generated content through analysis of eye movement patterns and cognitive assessments.
                        </p>
                    </section>

                    {/* Data Collection */}
                    <section>
                        <h3 className="font-bold text-gray-900 mb-4">
                            Data Collection
                        </h3>
                        <p className="text-sm text-gray-700 leading-relaxed">
                            Demographic information, eye-tracking data (fixation points, saccades, pupil dilation, gaze trajectory), response data (trustworthiness, confidence, accuracy), and session metadata.
                        </p>
                    </section>

                    {/* Privacy */}
                    <section>
                        <h3 className="font-bold text-gray-900 mb-4">
                            Privacy & Rights
                        </h3>
                        <div className="text-sm text-gray-600 space-y-3 leading-relaxed">
                            <p>
                                Your data will be <strong>anonymized</strong> and used solely for academic research.
                                It will not be linked to your personal identity.
                                You have the right to withdraw at any time. However, once data collection begins,
                                anonymized data cannot be retrieved or deleted.
                            </p>
                        </div>
                    </section>

                    <section className="p-6 border-2 border-red-600 border-solid rounded-lg bg-gray-50">
                        <h3 className="font-bold text-gray-900 mb-4">
                            Important: Eye Tracking
                        </h3>
                        <p className="text-gray-700 leading-relaxed text-sm">
                            We will be tracking your eye movements during this experiment. 
                            Please check the connection status in the top right corner. If the connection to the eye tracker is lost (red status),
                            <strong> please notify the experimenter immediately</strong>.
                            Also, please try to keep your head still and look at the screen.
                        </p>
                    </section>

                    {/* Consent Checkboxes */}
                    <section className="pt-6 border-t border-gray-100">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-gray-900">Confirmation</h3>
                            <button
                                onClick={toggleAll}
                                className="text-sm text-blue-600 hover:text-blue-800 font-medium hover:underline"
                            >
                                Select All
                            </button>
                        </div>

                        <div className="space-y-3">
                            {([
                                { k: 'readStudyInfo', label: 'I have read and understood the study purpose.' },
                                { k: 'minAge', label: 'I confirm that I am at least 18 years old.' },
                                { k: 'readInfo', label: 'I have read the study information provided.' },
                                { k: 'voluntary', label: 'I understand my participation is voluntary.' },
                                { k: 'eyeTracking', label: 'I consent to the collection of my eye-tracking data.' },
                                { k: 'demographics', label: 'I consent to the collection of demographic info.' },
                                { k: 'anonymized', label: 'I understand my data will be anonymized.' },
                                { k: 'agree', label: 'I agree to participate in this study.' },
                            ] as const satisfies ReadonlyArray<{ k: ConfirmationKey; label: string }>).map(({ k, label }) => (
                                <label key={k} className="flex items-start gap-3 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={consent[k]}
                                        onChange={(e) => setConsent({ ...consent, [k]: e.target.checked })}
                                        className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 transition-colors"
                                    />
                                    <span className="text-sm text-gray-700 group-hover:text-gray-900 ml-1">{label}</span>
                                </label>
                            ))}
                        </div>

                        <div className="mt-6 pt-4 border-t border-gray-100 opacity-75">
                            <label className="flex items-start gap-3 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={consent.futureShare}
                                    onChange={(e) => setConsent({ ...consent, futureShare: e.target.checked })}
                                    className="mt-1 w-4 h-4 text-gray-400 rounded border-gray-300 focus:ring-gray-500"
                                />
                                <span className="text-sm text-gray-500 group-hover:text-gray-700 ml-1">
                                    (Optional) I consent to sharing anonymized data for future academic studies.
                                </span>
                            </label>
                        </div>
                    </section>

                    {/* Signature */}
                    <section className="grid sm:grid-cols-2 gap-6 p-6 bg-gray-50 rounded-lg">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Participant Name</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                                placeholder="Full Name"
                                value={signature}
                                onChange={e => setSignature(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Date</label>
                            <div className="w-full px-4 py-2 rounded border border-gray-300 bg-gray-100 text-gray-600 cursor-not-allowed">
                                {consentDate}
                            </div>
                        </div>
                    </section>

                    <div>
                        <button
                            onClick={() => isFormValid && onComplete({ consent, signature, consentDate })}
                            disabled={!isFormValid}
                            className={`px-8 py-3 rounded-lg font-semibold transition-colors shadow-sm
                                ${isFormValid
                                    ? 'bg-gray-900 hover:bg-gray-800 text-white'
                                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                }`}
                        >
                            Begin Experiment
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
