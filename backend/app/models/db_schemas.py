from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime


class SessionCreate(BaseModel):
    participant_id: Optional[str] = None
    session_metadata: Optional[Dict[str, Any]] = None


class SessionResponse(BaseModel):
    id: int
    session_id: str
    participant_id: Optional[str]
    start_time: datetime
    end_time: Optional[datetime]
    eye_tracker_model: Optional[str]
    eye_tracker_serial: Optional[str]
    
    class Config:
        from_attributes = True


class SessionEndRequest(BaseModel):
    notes: Optional[str] = None


class GazeEventExport(BaseModel):
    timestamp: float
    x: float
    y: float
    screen_x: Optional[float]
    screen_y: Optional[float]
    span_id: Optional[str]
    span_text: Optional[str]
    
    class Config:
        from_attributes = True


class VerificationExport(BaseModel):
    timestamp: datetime
    span_id: str
    span_text: str
    verdict: str
    explanation: Optional[str]
    sources: List[Dict[str, Any]]
    triggered_by: Optional[str]
    dwell_time_ms: Optional[float]
    
    class Config:
        from_attributes = True


class GazeMetricsExport(BaseModel):
    span_id: str
    total_dwell_time_ms: float
    fixation_count: int
    entry_count: int
    regression_count: int
    uncertainty_score: Optional[float]
    uncertainty_reason: Optional[str]
    verification_triggered: bool
    
    class Config:
        from_attributes = True


class SessionDataExport(BaseModel):
    session: SessionResponse
    gaze_events_count: int
    verifications: List[VerificationExport]
    metrics: List[GazeMetricsExport]


class GazeEventIn(BaseModel):
    timestamp: float
    x: float
    y: float
    screen_x: Optional[float] = None
    screen_y: Optional[float] = None
    left_validity: Optional[bool] = None
    right_validity: Optional[bool] = None
    span_id: Optional[str] = None
    span_text: Optional[str] = None

class BulkGazeEventsRequest(BaseModel):
    events: List[GazeEventIn]


class UpdateUserFeedbackRequest(BaseModel):
    verification_id: int
    user_agreed: bool
    user_feedback: Optional[str] = None


class QuestionnaireSubmitRequest(BaseModel):
    session_id: int
    trial_id: str
    # Q1 is intentionally NOT asked for Block 1 (first half of trials) to reduce study-awareness effects.
    # When not asked, q1_hallucinated should be null and q1_hallucinated_asked=false.
    q1_hallucinated: Optional[bool] = None
    q1_hallucinated_asked: bool = True
    # 1 = first block (Q1 not asked), 2 = second block (Q1 asked)
    trial_block: Optional[int] = None
    q2_mental_demand: int  # 0..20
    started_at_ms: Optional[float] = None
    finished_reading_at_ms: Optional[float] = None
    submitted_at_ms: Optional[float] = None
    # Combined trial gaze data (reading + in-trial questionnaire)
    # Each point is expected to be {x, y, timestamp, left_validity, right_validity}
    trial_gaze_points: Optional[List[dict]] = None

    # Legacy split fields (kept temporarily for compatibility)
    questionnaire_start_time_ms: Optional[float] = None
    questionnaire_gaze_points: Optional[List[dict]] = None


class TrialCompleteRequest(BaseModel):
    """Submit a completed trial with full-trial gaze points.

    This is used for trials without an in-trial questionnaire (e.g., Block 1),
    so we still persist + preprocess gaze once per trial.
    """

    session_id: int
    trial_id: str
    started_at_ms: Optional[float] = None
    submitted_at_ms: Optional[float] = None
    trial_gaze_points: Optional[List[dict]] = None


class ConsentSubmitRequest(BaseModel):
    """Pre-questionnaire consent submission.

    - Non-PII consent flags are stored in the main DB (table: consents)
    - Signature is stored in the separate consent DB (table: consent_signatures)
    """

    session_id: int
    consent_flags: Dict[str, bool]
    future_share: bool = False
    consent_date: str
    signature: str


class ConsentSubmitResponse(BaseModel):
    message: str
    id: int





class TopicSelectionSubmitRequest(BaseModel):
    session_id: int
    selected_topic_ids: List[int]


class DemographicsSubmitRequest(BaseModel):
    session_id: int
    age: int
    gender: str
    gender_self_describe: Optional[str] = None
    race: Optional[str] = None
    race_other: Optional[str] = None

    education: str
    education_other: Optional[str] = None
    field_of_study: str
    field_of_study_other: Optional[str] = None
    english_proficiency: str

    llm_usage_frequency: str
    ai_trust: str
    ai_hallucination_experience: str

    vision_conditions: List[str]
    vision_condition_other: Optional[str] = None

    privacy_consent: bool
    share_data_consent: bool
    summary_consent: Optional[bool] = None
    consent_date: str


class DemographicsSubmitResponse(BaseModel):
    message: str
    id: int


class PostSurveySubmitRequest(BaseModel):
    session_id: int

    comments: Optional[str] = None

    llm_usage_models: Optional[List[str]] = None
    llm_usage_models_other: Optional[str] = None
    llm_usage_history: Optional[str] = None
    llm_usage_frequency: Optional[str] = None
    llm_usage_tasks: Optional[List[str]] = None
    llm_usage_tasks_other: Optional[str] = None

    trust_dismay: Optional[str] = None
    trust_wellbeing: Optional[str] = None
    trust_prompting: Optional[str] = None
    trust_rely: Optional[str] = None
    trust_last_word: Optional[str] = None
    trust_more_than_people: Optional[str] = None

    critical_reliant: Optional[str] = None
    critical_security: Optional[str] = None
    critical_exposure: Optional[str] = None
    critical_fact_check: Optional[str] = None
    critical_dependent: Optional[str] = None

    literacy_black_box: Optional[str] = None
    tech_understand: Optional[str] = None
    tech_basic: Optional[str] = None

    errors_description: Optional[str] = None
    errors_verification_strategy: Optional[str] = None
    errors_confidence: Optional[str] = None


class PostSurveySubmitResponse(BaseModel):
    message: str
    id: int



