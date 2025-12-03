from pydantic import BaseModel
from typing import List, Optional

class GenerateTextRequest(BaseModel):
    prompt: Optional[str] = None

class GenerateTextResponse(BaseModel):
    text: str

# Schemas for potential future regression detection feature
class GazeEvent(BaseModel):
    """Gaze event data - currently unused but kept for future regression detection."""
    spanId: str
    timestamp: float
    rawX: float
    rawY: float

class ProcessGazeRequest(BaseModel):
    """Request for gaze processing - currently unused but kept for future features."""
    events: List[GazeEvent]

class SpanUncertainty(BaseModel):
    """Uncertainty score for a span - currently unused but kept for future features."""
    spanId: str
    uncertaintyScore: float  # 0.0 to 1.0
    reason: Optional[str] = None

class ProcessGazeResponse(BaseModel):
    """Response from gaze processing - currently unused but kept for future features."""
    uncertainSpans: List[SpanUncertainty]

class VerifySpanRequest(BaseModel):
    spanId: Optional[str] = None  # Frontend can provide this
    spanText: str
    context: str  # The surrounding text
    triggeredBy: Optional[str] = "manual"  # "dwell", "regression", "manual"
    dwellTimeMs: Optional[float] = None

class RetrievedSource(BaseModel):
    title: str
    url: str
    snippet: str
    score: float

class VerifySpanResponse(BaseModel):
    verdict: str # "Supported", "Contradicted", "Unclear"
    explanation: Optional[str] = None
    searchEntryPoint: Optional[str] = None
    sources: List[RetrievedSource]

class EyeTrackerStatusResponse(BaseModel):
    isConnected: bool
    deviceInfo: Optional[str] = None
    error: Optional[str] = None


# Gaze preprocessing schemas
class RawGazePointSchema(BaseModel):
    """Schema for raw gaze data point."""
    timestamp: float  # microseconds
    x: float  # normalized 0-1
    y: float  # normalized 0-1
    left_validity: bool
    right_validity: bool
    screen_x: Optional[float] = None
    screen_y: Optional[float] = None


class FixationSchema(BaseModel):
    """Schema for detected fixation event."""
    start_time: float  # microseconds
    end_time: float  # microseconds
    duration: float  # milliseconds
    x: float  # mean x position (normalized)
    y: float  # mean y position (normalized)
    screen_x: Optional[float] = None
    screen_y: Optional[float] = None
    point_count: int = 0
    dispersion: float = 0.0
    span_id: Optional[str] = None


class SaccadeSchema(BaseModel):
    """Schema for detected saccade event."""
    start_time: float  # microseconds
    end_time: float  # microseconds
    duration: float  # milliseconds
    start_x: float
    start_y: float
    end_x: float
    end_y: float
    amplitude: float  # degrees
    velocity: float  # degrees/second


class QualityMetricsSchema(BaseModel):
    """Schema for trial quality metrics."""
    total_samples: int
    valid_samples: int
    missing_percentage: float
    mean_calibration_error: Optional[float] = None
    is_valid: bool = True
    rejection_reason: Optional[str] = None
    fixation_count: Optional[int] = None
    saccade_count: Optional[int] = None


class PreprocessGazeRequest(BaseModel):
    """Request to preprocess raw gaze data."""
    session_id: str
    gaze_points: List[RawGazePointSchema]
    trial_id: Optional[str] = None
    velocity_threshold: Optional[float] = 100.0  # degrees/second (higher for noisy data)
    missing_threshold: Optional[float] = 0.4  # 40%
    save_to_db: bool = True


class PreprocessGazeResponse(BaseModel):
    """Response from gaze preprocessing."""
    quality_metrics: QualityMetricsSchema
    fixations: List[FixationSchema]
    saccades: List[SaccadeSchema]
    is_valid: bool
    message: Optional[str] = None
