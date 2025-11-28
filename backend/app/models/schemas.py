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
    spanText: str
    context: str # The surrounding text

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
