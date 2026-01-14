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
    q1_type: str  # 'no' | 'factual_incorrectness' | 'invention' | 'irrelevant_output' | 'logical_contradiction'
    q2_extent: Optional[str] = None  # 'small_detail' | 'some_parts' | 'about_half' | 'most_of_it' | 'almost_everything' | null (if q1 is 'no')
    q3_confidence: int  # 1..5
    started_at_ms: Optional[float] = None
    finished_reading_at_ms: Optional[float] = None
    submitted_at_ms: Optional[float] = None
    # Questionnaire gaze data
    questionnaire_start_time_ms: Optional[float] = None
    questionnaire_gaze_points: Optional[List[dict]] = None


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
    occupation: Optional[str] = None
    primary_language: Optional[str] = None
    english_proficiency: Optional[str] = None
    
    # Eye Tracking & Vision
    eye_tracker_experience: Optional[str] = None
    vision_correction: Optional[str] = None
    vision_correction_sphere: Optional[str] = None
    vision_correction_cylinder: Optional[str] = None
    vision_correction_axis: Optional[str] = None
    
    color_blindness: Optional[str] = None
    color_blindness_type: Optional[str] = None
    
    eye_conditions: Optional[List[str]] = None
    eye_conditions_other: Optional[str] = None
    
    makeup: Optional[str] = None
    makeup_other: Optional[str] = None
    
    handedness: Optional[str] = None
    handedness_other: Optional[str] = None
    
    dominant_eye: Optional[str] = None
    
    eye_color: Optional[str] = None
    eye_color_other: Optional[str] = None
    
    contacts_last_24h: Optional[str] = None
    contacts_during_exp: Optional[str] = None
    
    eye_condition_awareness: Optional[str] = None
    eye_condition_name: Optional[str] = None
    
    eye_operation: Optional[str] = None
    eye_operation_name: Optional[str] = None

    llm_usage_frequency: Optional[str] = None
    ai_trust: Optional[str] = None
    ai_hallucination_experience: Optional[str] = None
    
    # Legacy?
    vision_conditions: Optional[List[str]] = None
    vision_condition_other: Optional[str] = None

    privacy_consent: bool
    share_data_consent: bool
    summary_consent: Optional[bool] = None
    summary_email: Optional[str] = None
    signature: str
    consent_date: str


class TopicSelectionSubmitRequest(BaseModel):
    session_id: int
    selected_topic_ids: List[int]


class PostSurveySubmitRequest(BaseModel):
    session_id: int
    instruction_clarity: str  # Likert response
    equipment_comfort: str  # Likert response
    task_flow: str  # Likert response
    task_confidence: str  # Likert response
    cognitive_load: str  # Cognitive load response
    comments: Optional[str] = None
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
    q1_type: str  # 'no' | 'factual_incorrectness' | 'invention' | 'irrelevant_output' | 'logical_contradiction'
    q2_extent: Optional[str] = None  # 'small_detail' | 'some_parts' | 'about_half' | 'most_of_it' | 'almost_everything' | null (if q1 is 'no')
    q3_confidence: int  # 1..5
    started_at_ms: Optional[float] = None
    finished_reading_at_ms: Optional[float] = None
    submitted_at_ms: Optional[float] = None
    # Questionnaire gaze data
    questionnaire_start_time_ms: Optional[float] = None
    questionnaire_gaze_points: Optional[List[dict]] = None


class DemographicsSubmitRequest(BaseModel):
    session_id: int
    age: int
    gender: str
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
    summary_email: Optional[str] = None
    signature: str
    consent_date: str


class TopicSelectionSubmitRequest(BaseModel):
    session_id: int
    selected_topic_ids: List[int]


class PostSurveySubmitRequest(BaseModel):
    session_id: int
    instruction_clarity: str  # Likert response
    equipment_comfort: str  # Likert response
    task_flow: str  # Likert response
    task_confidence: str  # Likert response
    cognitive_load: str  # Cognitive load response
    comments: Optional[str] = None
