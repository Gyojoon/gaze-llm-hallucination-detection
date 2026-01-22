export type Condition = 'non_hallucinated' | 'hallucinated';

export interface TrialItemId {
  lectureId: number;
  questionId: number;
  condition: Condition;
}

export interface TrialItem extends TrialItemId {
  id: string;
  topicSummary: string;
  userQuestion: string;
  aiAnswer: string;
}

export interface QuestionnaireResponse {
  trialId: string;
  // Q1: Hallucination Type
  q1_type: 'no' | 'yes';
  // Q2: Extent of Hallucination (Removed/Deprecated)
  q2_extent: string | null;
  // Q3: Confidence (Removed/Deprecated)
  q3_confidence: number | null;
  // Q2 (New): Mental Demand (0-20)
  q4_mental_demand: number; // Keeping internal key name but logic treats it as Q2

  startedAt: number;
  finishedReadingAt: number;
  submittedAt: number;
}

export interface PrivacyConsent {
  privacyConsent: boolean;
  shareDataConsent: boolean;
  signature: string;
  consentDate: string;
}

export interface Demographics {
  // --- Part A: VIVA Experiment Questionnaire ---
  // Basic Info
  age: string;
  gender: string;
  genderSelfDescribe?: string;
  race: string;
  raceOther?: string;
  primaryLanguage: string;
  education: string;
  occupation: string;
  studyBackground: string;

  // Eye Tracking & Vision
  eyeTrackerExperience: string; // Daily, Weekly, ...
  visionCorrection: 'yes' | 'no' | ''; // "Are you nearsighted or farsighted?"
  visionCorrection_sphere?: string;
  visionCorrection_cylinder?: string;
  visionCorrection_axis?: string;

  colorBlindness: 'yes' | 'no' | 'unsure' | '';
  colorBlindnessType?: string;

  eyeConditions: string[]; // Cataracts, Glaucoma, etc.
  eyeConditionsOther?: string;

  makeup: 'yes' | 'no' | 'other' | '';
  makeupOther?: string; // e.g. eyelash extensions

  handedness: 'left' | 'right' | 'ambidextrous' | 'other' | '';
  handednessOther?: string;

  dominantEye: 'left' | 'right' | '';

  eyeColor: 'blue' | 'brown' | 'green' | 'hazelnut' | 'black' | 'gray' | 'other' | '';
  eyeColorOther?: string;

  // Specific Medical/Session Questions
  contactsLast24h: 'yes' | 'no' | '';
  contactsDuringExp: 'yes' | 'no' | '';

  eyeConditionAwareness: 'yes' | 'no' | ''; // "Are you aware of any conditions..."
  eyeConditionName?: string;

  eyeOperation: 'yes' | 'no' | '';
  eyeOperationName?: string;
}

export interface PostSurvey extends Demographics {
  // --- Part B: Survey Questions ---
  // Section 1: LLM Usage
  llmUsage_models: string[]; // Q1
  llmUsage_modelsOther?: string;
  llmUsage_history: string; // Q2
  llmUsage_frequency: string; // Q3
  llmUsage_tasks: string[]; // Q4
  llmUsage_tasksOther?: string;

  // Section 2: Trust (Likert 1-5)
  trust_dismay: string;
  trust_wellbeing: string;
  trust_prompting: string;
  trust_rely: string;
  trust_lastWord: string;
  trust_moreThanPeople: string;

  // Section 3: Critical Thinking (Likert 1-5)
  critical_reliant: string;
  critical_security: string;
  critical_exposure: string;
  critical_factCheck: string;
  critical_dependent: string;

  // Section 4: AI Literacy
  literacy_blackBox: string; // Q7

  // Section 5: Technical Engagement (Likert 1-6)
  tech_understand: string;
  tech_basic: string;

  // Section 6: Experience with LLM Errors
  errors_description: string; // Q9
  errors_verificationStrategy: string; // Q10
  errors_confidence: string; // Q11 (1-6)

  // Section 7: Comments
  comments: string;
}
