import React, { useState } from 'react';
import { PostSurvey } from '../types.experiment';

interface Props {
    onComplete: (data: PostSurvey) => void;
}

export const PostExperimentView: React.FC<Props> = ({ onComplete }) => {
    // Steps: demographics -> debrief -> survey
    const [step, setStep] = useState<'demographics' | 'debrief' | 'survey'>('demographics');

    const [formData, setFormData] = useState<PostSurvey>({
        // --- Part A: Demographics ---
        age: '',
        gender: '',
        genderSelfDescribe: '',
        race: '',
        raceOther: '',
        primaryLanguage: '',
        education: '',
        occupation: 'Student',
        studyBackground: '',
        eyeTrackerExperience: '',
        visionCorrection: '',
        visionCorrection_sphere: '',
        visionCorrection_cylinder: '',
        visionCorrection_axis: '',
        colorBlindness: '',
        colorBlindnessType: '',
        eyeConditions: [],
        eyeConditionsOther: '',
        makeup: '',
        makeupOther: '',
        handedness: '',
        handednessOther: '',
        dominantEye: '',
        eyeColor: '',
        eyeColorOther: '',
        contactsLast24h: '',
        contactsDuringExp: '',
        eyeConditionAwareness: '',
        eyeConditionName: '',
        eyeOperation: '',
        eyeOperationName: '',

        // --- Part B: Post Survey ---
        // Section 1: LLM Usage
        llmUsage_models: [],
        llmUsage_modelsOther: '',
        llmUsage_history: '',
        llmUsage_frequency: '',
        llmUsage_tasks: [],
        llmUsage_tasksOther: '',

        // Section 2: Trust (1-5)
        trust_dismay: '',
        trust_wellbeing: '',
        trust_prompting: '',
        trust_rely: '',
        trust_lastWord: '',
        trust_moreThanPeople: '',

        // Section 3: Critical Thinking (1-5)
        critical_reliant: '',
        critical_security: '',
        critical_exposure: '',
        critical_factCheck: '',
        critical_dependent: '',

        // Section 4: AI Literacy
        literacy_blackBox: '',

        // Section 5: Technical Engagement (1-6)
        tech_understand: '',
        tech_basic: '',

        // Section 6: Errors
        errors_description: '',
        errors_verificationStrategy: '',
        errors_confidence: '',

        // Section 7: Comments
        comments: '',
    });

    const handleChange = (field: keyof PostSurvey, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleMultiSelect = (field: 'llmUsage_models' | 'llmUsage_tasks' | 'eyeConditions', value: string) => {
        setFormData(prev => {
            const current = prev[field] as string[];
            if (current.includes(value)) return { ...prev, [field]: current.filter(v => v !== value) };
            return { ...prev, [field]: [...current, value] };
        });
    };

    const LikertScale = ({ field, range, labels }: { field: keyof PostSurvey, range: number[], labels?: string[] }) => (
        <div className="flex flex-col gap-2 my-2">
            <div className="flex justify-between px-2 text-xs text-gray-500">
                <span>{labels?.[0]}</span>
                <span>{labels?.[labels.length - 1]}</span>
            </div>
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg">
                {range.map(num => (
                    <label key={num} className="flex flex-col items-center cursor-pointer hover:scale-110 transition-transform">
                        <input
                            type="radio"
                            name={field}
                            checked={String(formData[field]) === String(num)}
                            onChange={() => handleChange(field, String(num))}
                            className="w-5 h-5 text-blue-600 mb-1"
                        />
                        <span className="text-sm font-bold text-gray-700">{num}</span>
                    </label>
                ))}
            </div>
        </div>
    );

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const renderDemographics = () => (
        <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-700 p-8 text-white rounded-t-2xl -mx-8 -mt-8 mb-8">
                <h2 className="text-3xl font-bold mb-2">Part A: Demographics</h2>
                <p className="opacity-90">Please tell us a bit about yourself.</p>
            </div>

            {/* Basic Info */}
            <section className="space-y-6">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-2">1. Basic Information</h3>

                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block font-bold mb-2">Age</label>
                        <input type="number" value={formData.age} onChange={e => handleChange('age', e.target.value)} className="border p-3 rounded w-full" placeholder="e.g. 25" />
                    </div>
                    <div>
                        <label className="block font-bold mb-2">Gender</label>
                        <select className="border p-3 rounded w-full" value={formData.gender} onChange={e => handleChange('gender', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Non-binary">Non-binary</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                            <option value="Self-describe">Self-describe</option>
                        </select>
                        {formData.gender === 'Self-describe' && <input type="text" placeholder="Describe..." className="mt-2 w-full border p-2 rounded" value={formData.genderSelfDescribe} onChange={e => handleChange('genderSelfDescribe', e.target.value)} />}
                    </div>

                    <div>
                        <label className="block font-bold mb-2">Race/Ethnicity</label>
                        <select className="border p-3 rounded w-full" value={formData.race} onChange={e => handleChange('race', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="Asian">Asian</option>
                            <option value="Black/African">Black/African American</option>
                            <option value="Hispanic">Hispanic/Latino</option>
                            <option value="White">White/Caucasian</option>
                            <option value="Mixed">Mixed</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div>
                        <label className="block font-bold mb-2">Primary Language</label>
                        <input type="text" value={formData.primaryLanguage} onChange={e => handleChange('primaryLanguage', e.target.value)} className="border p-3 rounded w-full" />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block font-bold mb-2">Education Level</label>
                        <select className="border p-3 rounded w-full" value={formData.education} onChange={e => handleChange('education', e.target.value)}>
                            <option value="">Select...</option>
                            <option value="High School">High School</option>
                            <option value="Bachelors">Bachelor's Degree</option>
                            <option value="Masters">Master's Degree</option>
                            <option value="PhD">PhD</option>
                            <option value="Trade">Trade School</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <label className="block font-bold mb-2">Field of Study</label>
                        {/* Occupation is hidden/assumed Student, we just want field of study */}
                        <input type="text" value={formData.studyBackground} onChange={e => handleChange('studyBackground', e.target.value)} className="border p-3 rounded w-full" placeholder="e.g. Computer Science, Psychology..." />
                    </div>
                </div>
            </section>

            {/* Vision & Eye Tracking */}
            <section className="space-y-6">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-2">2. Vision & Eye Tracking</h3>

                {/* Tracking Experience */}
                <div>
                    <label className="block font-bold mb-2">Eye Tracking Experience</label>
                    <select className="border p-3 rounded w-full" value={formData.eyeTrackerExperience} onChange={e => handleChange('eyeTrackerExperience', e.target.value)}>
                        <option value="">Select...</option>
                        <option value="Daily">Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Rarely">Rarely</option>
                        <option value="Never">Never</option>
                    </select>
                </div>

                {/* Handedness */}
                <div>
                    <label className="block font-bold mb-2">Handedness (Dominant Hand)</label>
                    <div className="flex flex-wrap gap-4">
                        {['Left', 'Right', 'Ambidextrous', 'Other'].map(opt => (
                            <label key={opt} className="flex items-center space-x-2">
                                <input type="radio" name="handedness" checked={formData.handedness.toLowerCase() === opt.toLowerCase()} onChange={() => handleChange('handedness', opt.toLowerCase())} />
                                <span>{opt}</span>
                            </label>
                        ))}
                    </div>
                    {formData.handedness === 'other' && (
                        <input type="text" placeholder="Please specify..." className="mt-2 w-full border p-2 rounded" value={formData.handednessOther} onChange={e => handleChange('handednessOther', e.target.value)} />
                    )}
                </div>

                {/* Dominant Eye */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <label className="block font-bold mb-2 text-blue-900">Dominant Eye Test</label>
                    <p className="text-sm text-blue-800 mb-4 bg-white p-3 rounded border border-blue-100 italic">
                        <strong>Test Instruction:</strong> Focus on a distant object at least 20 feet away.
                        Extend both arms forward and form a triangle with your thumbs and index fingers.
                        Slowly bring your hands closer to your face while keeping the object in the triangle.
                        The eye properly centered on the object is your dominant eye.
                    </p>
                    <div className="flex gap-6">
                        {['Left', 'Right'].map(opt => (
                            <label key={opt} className="flex items-center space-x-2 font-bold text-gray-700">
                                <input type="radio" name="dominantEye" checked={formData.dominantEye.toLowerCase() === opt.toLowerCase()} onChange={() => handleChange('dominantEye', opt.toLowerCase())} />
                                <span>{opt}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Eye Color */}
                <div>
                    <label className="block font-bold mb-2">Eye Color</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {['Blue', 'Brown', 'Green', 'Hazelnut', 'Black', 'Gray', 'Other'].map(opt => (
                            <label key={opt} className="flex items-center space-x-2 bg-gray-50 p-2 rounded cursor-pointer hover:bg-gray-100">
                                <input type="radio" name="eyeColor" checked={formData.eyeColor.toLowerCase() === opt.toLowerCase()} onChange={() => handleChange('eyeColor', opt.toLowerCase())} />
                                <span>{opt}</span>
                            </label>
                        ))}
                    </div>
                    {formData.eyeColor === 'other' && (
                        <input type="text" placeholder="Color..." className="mt-2 w-full border p-2 rounded" value={formData.eyeColorOther} onChange={e => handleChange('eyeColorOther', e.target.value)} />
                    )}
                </div>

                {/* Color Blindness */}
                <div>
                    <label className="block font-bold mb-2">Color Blindness</label>
                    <div className="space-y-2">
                        <label className="flex items-center space-x-2"><input type="radio" name="cb" checked={formData.colorBlindness === 'no'} onChange={() => handleChange('colorBlindness', 'no')} /><span>No</span></label>
                        <label className="flex items-center space-x-2"><input type="radio" name="cb" checked={formData.colorBlindness === 'unsure'} onChange={() => handleChange('colorBlindness', 'unsure')} /><span>Unsure</span></label>
                        <label className="flex items-center space-x-2"><input type="radio" name="cb" checked={formData.colorBlindness === 'yes'} onChange={() => handleChange('colorBlindness', 'yes')} /><span>Yes</span></label>
                    </div>
                    {formData.colorBlindness === 'yes' && (
                        <input type="text" placeholder="Please specify type if known (e.g. Red-Green)..." className="mt-2 w-full border p-2 rounded" value={formData.colorBlindnessType} onChange={e => handleChange('colorBlindnessType', e.target.value)} />
                    )}
                </div>

                {/* Medical Conditions */}
                <div>
                    <label className="block font-bold mb-2">Other Eye Conditions (Select all that apply)</label>
                    <div className="grid grid-cols-2 gap-2 bg-gray-50 p-4 rounded border border-gray-200">
                        {['Cataracts', 'Glaucoma', 'Strabismus (crossed eyes)', 'Amblyopia (lazy eye)', 'Eye floaters', 'None', 'Other'].map(opt => (
                            <label key={opt} className="flex items-center space-x-2">
                                <input type="checkbox" checked={formData.eyeConditions.includes(opt)} onChange={() => handleMultiSelect('eyeConditions', opt)} />
                                <span>{opt}</span>
                            </label>
                        ))}
                    </div>
                    {formData.eyeConditions.includes('Other') && (
                        <input type="text" placeholder="Please specify..." className="mt-2 w-full border p-2 rounded" value={formData.eyeConditionsOther} onChange={e => handleChange('eyeConditionsOther', e.target.value)} />
                    )}
                </div>

                {/* Operations & Awareness */}

                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block font-bold mb-2">Are you aware of any conditions affecting your eyes? (e.g., cataract, glaucoma, diabetic retinopathy, etc.)</label>
                        <div className="flex gap-4 mb-2">
                            <label className="flex items-center space-x-2"><input type="radio" name="condAware" checked={formData.eyeConditionAwareness === 'no'} onChange={() => handleChange('eyeConditionAwareness', 'no')} /><span>No</span></label>
                            <label className="flex items-center space-x-2"><input type="radio" name="condAware" checked={formData.eyeConditionAwareness === 'yes'} onChange={() => handleChange('eyeConditionAwareness', 'yes')} /><span>Yes</span></label>
                        </div>
                        {formData.eyeConditionAwareness === 'yes' && (
                            <input type="text" placeholder="Name of the eye condition..." className="w-full border p-2 rounded" value={formData.eyeConditionName} onChange={e => handleChange('eyeConditionName', e.target.value)} />
                        )}
                    </div>

                    <div>
                        <label className="block font-bold mb-2">Have you had any operations on your eyes? (e.g., LASIK, intraocular lens, glaucoma surgery, corneal surgery, etc.)</label>
                        <div className="flex gap-4 mb-2">
                            <label className="flex items-center space-x-2"><input type="radio" name="ops" checked={formData.eyeOperation === 'no'} onChange={() => handleChange('eyeOperation', 'no')} /><span>No</span></label>
                            <label className="flex items-center space-x-2"><input type="radio" name="ops" checked={formData.eyeOperation === 'yes'} onChange={() => handleChange('eyeOperation', 'yes')} /><span>Yes</span></label>
                        </div>
                        {formData.eyeOperation === 'yes' && (
                            <input type="text" placeholder="Name of the operation and eye..." className="w-full border p-2 rounded" value={formData.eyeOperationName} onChange={e => handleChange('eyeOperationName', e.target.value)} />
                        )}
                    </div>
                </div>

                {/* Vision Correction Details */}
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <label className="block font-bold mb-2">Are you nearsighted or farsighted?</label>
                    <div className="flex gap-4 mb-3">
                        <label className="flex items-center space-x-2"><input type="radio" name="visCorr" checked={formData.visionCorrection === 'no'} onChange={() => handleChange('visionCorrection', 'no')} /><span>No</span></label>
                        <label className="flex items-center space-x-2"><input type="radio" name="visCorr" checked={formData.visionCorrection === 'yes'} onChange={() => handleChange('visionCorrection', 'yes')} /><span>Yes</span></label>
                    </div>
                    {formData.visionCorrection === 'yes' && (
                        <div className="grid grid-cols-3 gap-3 animate-in fade-in">
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500">Sphere (dpt)</label>
                                <input type="text" className="w-full border p-2 rounded" value={formData.visionCorrection_sphere} onChange={e => handleChange('visionCorrection_sphere', e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500">Cylinder (dpt)</label>
                                <input type="text" className="w-full border p-2 rounded" value={formData.visionCorrection_cylinder} onChange={e => handleChange('visionCorrection_cylinder', e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500">Axis (°)</label>
                                <input type="text" className="w-full border p-2 rounded" value={formData.visionCorrection_axis} onChange={e => handleChange('visionCorrection_axis', e.target.value)} />
                            </div>
                        </div>
                    )}
                </div>

                {/* Contact Lenses */}
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block font-bold mb-2">Have you worn contact lenses in the last 24 hours?</label>
                        <div className="flex gap-4">
                            <label className="flex items-center space-x-2"><input type="radio" name="cl24" checked={formData.contactsLast24h === 'yes'} onChange={() => handleChange('contactsLast24h', 'yes')} /><span>Yes</span></label>
                            <label className="flex items-center space-x-2"><input type="radio" name="cl24" checked={formData.contactsLast24h === 'no'} onChange={() => handleChange('contactsLast24h', 'no')} /><span>No</span></label>
                        </div>
                    </div>
                    <div>
                        <label className="block font-bold mb-2">Will you wear contact lenses during this experiment?</label>
                        <div className="flex gap-4">
                            <label className="flex items-center space-x-2"><input type="radio" name="clexp" checked={formData.contactsDuringExp === 'yes'} onChange={() => handleChange('contactsDuringExp', 'yes')} /><span>Yes</span></label>
                            <label className="flex items-center space-x-2"><input type="radio" name="clexp" checked={formData.contactsDuringExp === 'no'} onChange={() => handleChange('contactsDuringExp', 'no')} /><span>No</span></label>
                        </div>
                    </div>
                </div>

                {/* Makeup */}
                <div>
                    <label className="block font-bold mb-2">Are you wearing makeup around the eyes?</label>
                    <div className="flex flex-col space-y-2">
                        <label className="flex items-center space-x-2"><input type="radio" name="makeup" checked={formData.makeup === 'yes'} onChange={() => handleChange('makeup', 'yes')} /><span>Yes (e.g. mascara, eyeliner)</span></label>
                        <label className="flex items-center space-x-2"><input type="radio" name="makeup" checked={formData.makeup === 'no'} onChange={() => handleChange('makeup', 'no')} /><span>No</span></label>
                        <label className="flex items-center space-x-2"><input type="radio" name="makeup" checked={formData.makeup === 'other'} onChange={() => handleChange('makeup', 'other')} /><span>Other (e.g. extensions)</span></label>
                    </div>
                    {formData.makeup === 'other' && (
                        <input type="text" placeholder="Please specify..." className="mt-2 w-full border p-2 rounded" value={formData.makeupOther} onChange={e => handleChange('makeupOther', e.target.value)} />
                    )}
                </div>

            </section>

            <div className="flex justify-end pt-6">
                <button
                    onClick={() => { setStep('debrief'); scrollToTop(); }}
                    className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg"
                    disabled={!formData.age || !formData.gender || !formData.handedness || !formData.dominantEye}
                >
                    Next: Study Context
                </button>
            </div>
        </div>
    );

    const renderDebrief = () => (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="bg-blue-100 p-8 rounded-t-2xl -mx-8 -mt-8 mb-8 border-b border-blue-200">
                <h2 className="text-3xl font-bold text-blue-900 mb-2">ℹ️ Study Context: AI Hallucinations</h2>
                <p className="text-blue-800">Please read this short debriefing before proceeding to the final survey.</p>
            </div>

            <div className="prose max-w-none text-gray-700">
                <p className="text-lg">
                    Thank you for completing the eye-tracking portion. We can now reveal that the study focused on your ability to detect
                    <strong> AI Hallucinations</strong>—instances where the AI generates incorrect or misleading information.
                    We used the following taxonomy (<em>Liao, Q. V., et al. (2025). "My AI is Lying to Me": User-reported LLM hallucinations in AI mobile apps reviews. Nature.</em>) to categorize these errors:
                </p>

                <div className="overflow-x-auto my-6 border rounded-lg shadow-sm">
                    <table className="w-full text-left bg-white text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-4 font-bold w-16">ID</th>
                                <th className="p-4 font-bold w-1/4">Type</th>
                                <th className="p-4 font-bold">Definition</th>
                                <th className="p-4 font-bold w-1/3">Example</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            <tr><td className="p-4 font-bold text-blue-800">H1</td><td className="p-4 font-semibold">Factual Incorrectness</td><td className="p-4">False info contradicting facts.</td><td className="p-4 italic">"Paris is the capital of England."</td></tr>
                            <tr><td className="p-4 font-bold text-blue-800">H2</td><td className="p-4 font-semibold">Fabricated Information</td><td className="p-4">Non-existent details/sources.</td><td className="p-4 italic">"Invented 'solar-salt' spice."</td></tr>
                            <tr><td className="p-4 font-bold text-blue-800">H3</td><td className="p-4 font-semibold">Nonsensical Output</td><td className="p-4">Semantically meaningless.</td><td className="p-4 italic">"Asked for sci-fi, gave farm animals."</td></tr>
                            <tr><td className="p-4 font-bold text-blue-800">H4</td><td className="p-4 font-semibold">Logical Inconsistency</td><td className="p-4">Self-contradictory.</td><td className="p-4 italic">"Event is Sat... later says Tue."</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex justify-end pt-6">
                <button
                    onClick={() => { setStep('survey'); scrollToTop(); }}
                    className="px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-lg"
                >
                    Continue to Part B: Post-Survey
                </button>
            </div>
        </div>
    );

    const renderSurvey = () => {
        const isValid =
            formData.llmUsage_frequency !== '' &&
            formData.trust_dismay !== '' &&
            formData.critical_reliant !== '' &&
            formData.literacy_blackBox !== '' &&
            formData.errors_confidence !== '';

        return (
            <div className="space-y-10 animate-in slide-in-from-right-8 duration-500">
                <div className="bg-gradient-to-r from-green-600 to-teal-700 p-8 text-white rounded-t-2xl -mx-8 -mt-8 mb-8">
                    <h2 className="text-3xl font-bold mb-2">Part B: Post-Experiment Survey</h2>
                    <p className="opacity-90">Your thoughts on AI and LLMs.</p>
                </div>

                {/* Section 1: LLM Usage */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">1. LLM Usage</h2>
                    <div>
                        <label className="block font-bold mb-2">Q1. Which LLMs do you regularly use?</label>
                        <div className="grid grid-cols-2 gap-2">
                            {['ChatGPT', 'Gemini', 'Grok', 'Claude', 'Copilot', 'DeepSeek', 'Other'].map(opt => (
                                <label key={opt} className="flex items-center space-x-2 bg-gray-50 p-3 rounded cursor-pointer">
                                    <input type="checkbox" checked={formData.llmUsage_models.includes(opt)} onChange={() => handleMultiSelect('llmUsage_models', opt)} />
                                    <span>{opt}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block font-bold mb-2">Q2. How long have you been using LLMs?</label>
                        <select className="w-full border p-3 rounded-lg" value={formData.llmUsage_history} onChange={e => handleChange('llmUsage_history', e.target.value)}>
                            <option value="">Select...</option>
                            <option>Less than 1 month</option>
                            <option>1-3 months</option>
                            <option>4-6 months</option>
                            <option>6-12 months</option>
                            <option>More than 1 year</option>
                        </select>
                    </div>
                    <div>
                        <label className="block font-bold mb-2">Q3. Frequency of use?</label>
                        <select className="w-full border p-3 rounded-lg" value={formData.llmUsage_frequency} onChange={e => handleChange('llmUsage_frequency', e.target.value)}>
                            <option value="">Select...</option>
                            <option>Daily</option>
                            <option>Weekly</option>
                            <option>Monthly</option>
                            <option>Rarely</option>
                        </select>
                    </div>
                    <div>
                        <label className="block font-bold mb-2">Q4. Tasks?</label>
                        <div className="grid grid-cols-2 gap-2">
                            {['Writing', 'Research', 'Coding', 'Learning', 'Work', 'Other'].map(opt => (
                                <label key={opt} className="flex items-center space-x-2 bg-gray-50 p-3 rounded cursor-pointer">
                                    <input type="checkbox" checked={formData.llmUsage_tasks.includes(opt)} onChange={() => handleMultiSelect('llmUsage_tasks', opt)} />
                                    <span>{opt}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Trust */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">2. Trust</h2>
                    {[
                        { id: 'trust_dismay', q: 'I would feel dismay if LLMs were disrupted.' },
                        { id: 'trust_wellbeing', q: 'LLMs respond constructively to wellbeing concerns.' },
                        { id: 'trust_prompting', q: 'I invest time improving prompts.' },
                        { id: 'trust_rely', q: 'I rely on LLMs not to make mistakes.' },
                        { id: 'trust_lastWord', q: 'The last word is always mine.' },
                    ].map((item) => (
                        <div key={item.id}>
                            <p className="font-medium mb-1">{item.q}</p>
                            <LikertScale field={item.id as keyof PostSurvey} range={[1, 2, 3, 4, 5]} labels={['Disagree', 'Agree']} />
                        </div>
                    ))}
                </section>

                {/* Critical Thinking */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">3. Critical Thinking</h2>
                    {[
                        { id: 'critical_reliant', q: 'LLMs made me overly reliant.' },
                        { id: 'critical_security', q: 'False sense of security.' },
                        { id: 'critical_factCheck', q: 'I have to fact-check LLMs.' },
                    ].map((item) => (
                        <div key={item.id}>
                            <p className="font-medium mb-1">{item.q}</p>
                            <LikertScale field={item.id as keyof PostSurvey} range={[1, 2, 3, 4, 5]} labels={['Disagree', 'Agree']} />
                        </div>
                    ))}
                </section>

                {/* AI Literacy */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">4. AI Literacy</h2>
                    <p className="font-bold">Q7. What is the "black box" problem?</p>
                    {['Risk hard to calculate', 'Unknown decision making process', 'Users uninformed', 'Users have little knowledge'].map(opt => (
                        <label key={opt} className="block p-2 hover:bg-gray-50 rounded"><input type="radio" name="bb" value={opt} checked={formData.literacy_blackBox === opt} onChange={() => handleChange('literacy_blackBox', opt)} className="mr-2" />{opt}</label>
                    ))}
                </section>

                {/* Errors */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">5. Experience with Errors</h2>
                    <div>
                        <label className="block font-bold mb-2">Confidence in detecting hallucinations?</label>
                        <LikertScale field="errors_confidence" range={[1, 2, 3, 4, 5, 6]} labels={['Not at all', 'Extremely']} />
                    </div>
                    <div>
                        <label className="block font-bold mb-2">Please describe your past experience encountering AI hallucinations (e.g. what kind of errors, how often, etc.):</label>
                        <textarea className="w-full border p-3 rounded h-24" value={formData.errors_description} onChange={e => handleChange('errors_description', e.target.value)} />
                    </div>
                </section>

                {/* Comments */}
                <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">6. Feedback</h2>
                    <textarea className="w-full border p-3 rounded h-24" placeholder="Any comments..." value={formData.comments} onChange={e => handleChange('comments', e.target.value)} />
                </section>

                <div className="pt-8 text-center">
                    <button
                        onClick={() => onComplete(formData)}
                        disabled={!isValid}
                        className="px-12 py-4 bg-green-600 hover:bg-green-700 text-white font-bold text-xl rounded-full shadow-lg transform transition hover:scale-105 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
                    >
                        Submit & Finish Study
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="p-8">
                    {step === 'demographics' && renderDemographics()}
                    {step === 'debrief' && renderDebrief()}
                    {step === 'survey' && renderSurvey()}
                </div>
            </div>
        </div>
    );
};
