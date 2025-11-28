from pydantic import BaseModel
from typing import List, Optional

class GenerateTextRequest(BaseModel):
    prompt: Optional[str] = None

class GenerateTextResponse(BaseModel):
    text: str

class GazeEvent(BaseModel):
    spanId: str
    timestamp: float
    rawX: float
    rawY: float

class ProcessGazeRequest(BaseModel):
    events: List[GazeEvent]

class SpanUncertainty(BaseModel):
    spanId: str
    uncertaintyScore: float # 0.0 to 1.0
    reason: Optional[str] = None

class ProcessGazeResponse(BaseModel):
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
