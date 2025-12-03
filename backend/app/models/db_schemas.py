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
    q1_contains_errors: str  # 'yes' | 'no' | 'unsure'
    q2_confidence: int       # 1..5
    q3_extent: Optional[str] = None  # categorical when q1 = yes
    started_at_ms: Optional[float] = None
    finished_reading_at_ms: Optional[float] = None
    submitted_at_ms: Optional[float] = None
