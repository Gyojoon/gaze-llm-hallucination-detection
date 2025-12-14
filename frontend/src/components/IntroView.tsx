import React, { useState } from 'react';
import { Demographics } from '../types.experiment';

interface Props {
  onComplete: (demographics: Demographics) => void;
  onSkip?: () => void;
}

export const IntroView: React.FC<Props> = ({ onComplete, onSkip }) => {
  const [step, setStep] = useState<'welcome' | 'privacy' | 'demographics'>('welcome');

  const [formData, setFormData] = useState<Demographics>({
    age: '',
    gender: '',
    education: '',
    educationOther: '',
    fieldOfStudy: '',
    fieldOfStudyOther: '',
    englishProficiency: '',
    llmUsageFrequency: '',
    aiTrust: '',
    aiHallucinationExperience: '',
    visionConditions: [],
    visionConditionOther: '',
    privacyConsent: false,
    shareDataConsent: false,
    summaryConsent: false,
    summaryEmail: '',
    signature: '',
    consentDate: new Date().toISOString().split('T')[0]
  });

  const [privacyChecks, setPrivacyChecks] = useState({
    age: false,
    info: false,
    voluntary: false,
    eyeData: false,
    demoData: false,
    responseData: false,
    anonymized: false,
    agree: false
  });

  const handlePrivacyCheck = (key: keyof typeof privacyChecks) => {
    const updated = { ...privacyChecks, [key]: !privacyChecks[key] };
    setPrivacyChecks(updated);
    const allMandatory = Object.values(updated).every(Boolean);
    setFormData(prev => ({ ...prev, privacyConsent: allMandatory }));
  };

  const handleVisionChange = (condition: string) => {
    setFormData(prev => {
      const current = prev.visionConditions;
      return current.includes(condition)
        ? { ...prev, visionConditions: current.filter(c => c !== condition) }
        : { ...prev, visionConditions: [...current, condition] };
    });
  };

  const isPrivacyValid = formData.privacyConsent && formData.signature.trim().length > 0;

  const isDemographicsValid =
    (typeof formData.age === 'number' && formData.age >= 18 && formData.age <= 80) &&
    !!formData.gender &&

    !!formData.education &&
    (formData.education !== 'Other' || !!formData.educationOther) &&
    !!formData.fieldOfStudy &&
    (formData.fieldOfStudy !== 'Other' || !!formData.fieldOfStudyOther) &&
    (!!formData.englishProficiency || formData.englishProficiency === 'Not applicable (English is my native language)') &&
    !!formData.llmUsageFrequency &&
    !!formData.aiTrust &&
    !!formData.aiHallucinationExperience &&
    formData.visionConditions.length > 0 &&
    (formData.visionConditions.includes('Other visual impairment') ? !!formData.visionConditionOther : true);

  if (step === 'welcome') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 flex items-center justify-center p-4">
        <div className="max-w-3xl w-full bg-white/10 backdrop-blur-lg rounded-3xl p-12 shadow-2xl border border-white/20 text-center animate-in fade-in zoom-in duration-500">
          <div className="mb-8 inline-block p-4 rounded-full bg-blue-500/20 text-blue-300">
            <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <h1 className="text-5xl font-bold text-white mb-6 tracking-tight">Gaze & Hallucination</h1>
          <p className="text-xl text-blue-100 mb-12 leading-relaxed max-w-2xl mx-auto">
            We are conducting a research experiment to observe how people read and interact with AI-generated content.
            We will be tracking your <span className="font-bold text-white">eye movements</span>.
          </p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => setStep('privacy')}
              className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white text-lg font-bold rounded-full transition-all transform hover:scale-105 shadow-lg hover:shadow-blue-500/50"
            >
              Start Experiment
            </button>
            {onSkip && (
              <button
                onClick={onSkip}
                className="px-10 py-4 bg-orange-500 hover:bg-orange-600 text-white text-lg font-bold rounded-full transition-all transform hover:scale-105 shadow-lg hover:shadow-orange-500/50"
              >
                Skip
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'privacy') {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 animate-in fade-in slide-in-from-right-8 duration-500">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Privacy Consent & Data Usage Agreement</h1>
          {onSkip && (
            <button
              onClick={onSkip}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors"
              title="Skip to next section"
            >
              Skip
            </button>
          )}
        </div>

        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-xl space-y-10">
          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Study Purpose</h2>
            </div>
            <p className="text-gray-600 leading-relaxed text-lg">
              This research investigates how individuals detect inaccurate or fabricated information (hallucinations) in AI-generated content through analysis of eye movement patterns and cognitive assessments.
            </p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Instructions</h2>
            </div>
            <div className="text-gray-600 leading-relaxed text-lg space-y-6">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Your Task:</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Read each AI response carefully.</li>
                  <li>Answer the questions related to the response.</li>
                  <li>Click "Submit & Next Trial" to proceed.</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Notes:</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>There are 24 trials in total.</li>
                  <li>You cannot go back to previous responses once submitted.</li>
                  <li>After the last trial, you will be asked to complete a short survey.</li>
                </ul>
              </div>

              <p className="font-medium text-indigo-800 bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                Important: To ensure accurate eye-tracking data, please try to keep your head relatively still and avoid excessive movement while reading.
              </p>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Data Collection</h2>
            </div>
            <p className="text-gray-600 mb-3">The following data will be collected:</p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                'Demographic information',
                'Eye-tracking data (fixation points, saccades, pupil dilation, gaze trajectory)',
                'Response data (trustworthiness, confidence, accuracy, written responses)',
                'Timestamp and session metadata'
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-gray-600 bg-gray-50 p-3 rounded-lg">
                  <svg className="w-5 h-5 text-green-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Data Usage & Privacy Protection</h2>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 text-blue-800 leading-relaxed">
              Your data will be <strong>anonymized</strong>, stored securely, used only for academic research, and analyzed in aggregate form. It will <strong>NOT</strong> be sold, used for other purposes, or linked to your personal identity.
            </div>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Your Rights</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              You have the right to withdraw at any time, request deletion of your data, and access your anonymized data.
            </p>
          </section>

          <div className="border-t pt-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">Consent Statement</h3>
              <button
                onClick={() => {
                  const allTrue = Object.keys(privacyChecks).reduce((acc, key) => ({ ...acc, [key]: true }), {} as typeof privacyChecks);
                  setPrivacyChecks(allTrue);
                  setFormData(prev => ({ ...prev, privacyConsent: true }));
                }}
                className="text-sm text-blue-600 hover:text-blue-800 font-semibold hover:underline transition-colors"
              >
                Select All
              </button>
            </div>
            <div className="space-y-3">
              {[
                { k: 'age', l: 'I confirm that I am at least 18 years old' },
                { k: 'info', l: 'I have read and understood the study information provided above' },
                { k: 'voluntary', l: 'I understand that my participation is voluntary and I can withdraw at any time' },
                { k: 'eyeData', l: 'I consent to the collection and use of my eye-tracking data as described' },
                { k: 'demoData', l: 'I consent to the collection and use of my demographic information as described' },
                { k: 'responseData', l: 'I consent to the collection and use of my response data as described' },
                { k: 'anonymized', l: 'I understand that my data will be anonymized and used for academic research purposes' },
                { k: 'agree', l: 'I agree to participate in this study' },
              ].map((item) => (
                <label key={item.k} className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={privacyChecks[item.k as keyof typeof privacyChecks]}
                    onChange={() => handlePrivacyCheck(item.k as keyof typeof privacyChecks)}
                    className="mt-1 w-5 h-5 text-blue-600 rounded focus:ring-blue-500 border-gray-300 transition-colors"
                  />
                  <span className="text-gray-700 group-hover:text-gray-900 transition-colors">{item.l}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-bold mb-4">Optional Additional Consent</h3>
            <div className="space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.shareDataConsent}
                  onChange={(e) => setFormData({ ...formData, shareDataConsent: e.target.checked })}
                  className="mt-1 w-5 h-5 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
                />
                <span className="text-gray-700">I consent to having my anonymized data shared with other researchers for future academic studies</span>
              </label>
            </div>
          </div>

          <div className="border-t pt-6 grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Participant Signature</label>
              <input
                type="text"
                placeholder="Type your full name"
                value={formData.signature}
                onChange={(e) => setFormData({ ...formData, signature: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={formData.consentDate}
                onChange={(e) => setFormData({ ...formData, consentDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <button
            onClick={() => setStep('demographics')}
            disabled={!isPrivacyValid}
            className="mt-8 w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Continue to Demographics
          </button>
        </div>
      </div>
    );
  }

  if (step === 'demographics') {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 animate-in fade-in slide-in-from-bottom-8 duration-500">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Part A: Participant Information</h1>
          {onSkip && (
            <button
              onClick={onSkip}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors"
              title="Skip to experiment"
            >
              Skip
            </button>
          )}
        </div>

        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm space-y-8">
          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">1. Age</label>
            <div className="max-w-xs">
              <input
                type="number"
                min="18"
                max="80"
                placeholder="Enter your age (18-80)"
                value={formData.age}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setFormData({ ...formData, age: isNaN(val) ? '' : val });
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-lg"
              />
              {formData.age !== '' && (formData.age < 18 || formData.age > 80) && (
                <p className="text-sm text-red-500 mt-2">Please enter a valid age between 18 and 80.</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">2. Gender</label>
            <div className="space-y-3">
              {['Male', 'Female', 'Non-binary', 'Prefer not to say'].map(opt => (
                <div key={opt}>
                  <label className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.gender === opt ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                    <input type="radio" name="gender" value={opt} checked={formData.gender === opt} onChange={() => setFormData({ ...formData, gender: opt })} className="w-4 h-4 text-blue-600" />
                    <span className="ml-3 text-gray-700">{opt}</span>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">3. Highest Level of Education Completed</label>
            <div className="space-y-3">
              {[
                'High school or equivalent',
                'Some college/university (no degree)',
                "Bachelor's degree",
                "Master's degree",
                'Doctoral degree (PhD, MD, JD, etc.)',
                'Other',
                'Prefer not to say'
              ].map(opt => (
                <div key={opt}>
                  <label className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.education === opt ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                    <input type="radio" name="education" value={opt} checked={formData.education === opt} onChange={() => setFormData({ ...formData, education: opt })} className="w-4 h-4 text-blue-600" />
                    <span className="ml-3 text-gray-700">{opt}</span>
                  </label>
                  {opt === 'Other' && formData.education === opt && (
                    <input type="text" placeholder="Please specify" value={formData.educationOther} onChange={e => setFormData({ ...formData, educationOther: e.target.value })} className="mt-2 ml-8 w-64 px-3 py-2 border rounded-md" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">4. Field of Study/Work</label>
            <select
              value={formData.fieldOfStudy}
              onChange={e => setFormData({ ...formData, fieldOfStudy: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Select your field...</option>
              {[
                'Computer Science/Information Technology',
                'Engineering (non-CS)',
                'Natural Sciences (Biology, Chemistry, Physics, etc.)',
                'Social Sciences (Psychology, Sociology, Economics, etc.)',
                'Humanities (Literature, History, Philosophy, etc.)',
                'Business/Management',
                'Healthcare/Medicine',
                'Education',
                'Arts/Design',
                'Other',
                'Prefer not to say'
              ].map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
            {formData.fieldOfStudy === 'Other' && (
              <input type="text" placeholder="Please specify" value={formData.fieldOfStudyOther} onChange={e => setFormData({ ...formData, fieldOfStudyOther: e.target.value })} className="mt-3 w-full px-4 py-2 border rounded-lg" />
            )}
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">5. English Proficiency</label>
            <div className="space-y-3">
              {[
                'Not applicable (English is my native language)',
                'Basic',
                'Intermediate',
                'Advanced',
                'Fluent/Native-like'
              ].map(opt => (
                <label key={opt} className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.englishProficiency === opt ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                  <input type="radio" name="english" value={opt} checked={formData.englishProficiency === opt} onChange={() => setFormData({ ...formData, englishProficiency: opt })} className="w-4 h-4 text-blue-600" />
                  <span className="ml-3 text-gray-700">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">6. Frequency of LLM Usage</label>
            <div className="space-y-3">
              {[
                'Never or almost never',
                'Rarely (a few times per year)',
                'Occasionally (a few times per month)',
                'Regularly (a few times per week)',
                'Frequently (daily or almost daily)'
              ].map(opt => (
                <label key={opt} className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.llmUsageFrequency === opt ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                  <input type="radio" name="llmUsage" value={opt} checked={formData.llmUsageFrequency === opt} onChange={() => setFormData({ ...formData, llmUsageFrequency: opt })} className="w-4 h-4 text-blue-600" />
                  <span className="ml-3 text-gray-700">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">7. Trust in AI-Generated Content</label>
            <div className="space-y-3">
              {[
                'Not at all trustworthy',
                'Slightly trustworthy',
                'Moderately trustworthy',
                'Very trustworthy',
                'Completely trustworthy'
              ].map(opt => (
                <label key={opt} className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.aiTrust === opt ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                  <input type="radio" name="aiTrust" value={opt} checked={formData.aiTrust === opt} onChange={() => setFormData({ ...formData, aiTrust: opt })} className="w-4 h-4 text-blue-600" />
                  <span className="ml-3 text-gray-700">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">8. Prior Experience with AI Errors</label>
            <div className="space-y-3">
              {[
                'Never',
                'Once or twice',
                'Several times',
                'Many times',
                "I'm not sure"
              ].map(opt => (
                <label key={opt} className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.aiHallucinationExperience === opt ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                  <input type="radio" name="experience" value={opt} checked={formData.aiHallucinationExperience === opt} onChange={() => setFormData({ ...formData, aiHallucinationExperience: opt })} className="w-4 h-4 text-blue-600" />
                  <span className="ml-3 text-gray-700">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-lg font-medium text-gray-800 mb-3">9. Vision Conditions (Select all that apply)</label>
            <div className="space-y-3">
              {[
                'No conditions',
                'Astigmatism',
                'Color blindness',
                'Other visual impairment',
                'Prefer not to say'
              ].map(opt => (
                <div key={opt}>
                  <label className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${formData.visionConditions.includes(opt) ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : ''}`}>
                    <input type="checkbox" checked={formData.visionConditions.includes(opt)} onChange={() => handleVisionChange(opt)} className="w-4 h-4 text-blue-600" />
                    <span className="ml-3 text-gray-700">{opt}</span>
                  </label>
                  {opt === 'Other visual impairment' && formData.visionConditions.includes(opt) && (
                    <input type="text" placeholder="Please specify" value={formData.visionConditionOther} onChange={e => setFormData({ ...formData, visionConditionOther: e.target.value })} className="mt-2 ml-8 w-64 px-3 py-2 border rounded-md" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => onComplete(formData)}
          disabled={!isDemographicsValid}
          className="mt-8 w-full py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          Submit & Start Experiment
        </button>
      </div>
    );
  }

  return null;
};
