from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    GenerateTextRequest, GenerateTextResponse,
    ProcessGazeRequest, ProcessGazeResponse,
    VerifySpanRequest, VerifySpanResponse,
    EyeTrackerStatusResponse
)
from app.services.gemini_service import gemini_service
from app.services.gaze_processing import gaze_processor
from app.services.tobii_service import tobii_service

import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/")
async def root():
    """Root endpoint showing available API endpoints"""
    return {
        "message": "Gaze-Based LLM Hallucination Detection API",
        "version": "1.0.0",
        "endpoints": {
            "health": "/api/health",
            "generate_text": "/api/generate_text",
            "process_gaze": "/api/process_gaze",
            "verify_span": "/api/verify_span",
            "websocket": "/ws/gaze"
        },
        "status": "running"
    }

@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "backend"}

@router.post("/generate_text", response_model=GenerateTextResponse)
async def generate_text(request: GenerateTextRequest):
    logger.info(f"Received generate_text request. Prompt length: {len(request.prompt) if request.prompt else 0}")
    text = await gemini_service.generate_text(request.prompt)
    logger.info(f"Generated text length: {len(text)}")
    return GenerateTextResponse(text=text)

@router.post("/process_gaze", response_model=ProcessGazeResponse)
async def process_gaze(request: ProcessGazeRequest):
    uncertain_spans = gaze_processor.process(request.events)
    if uncertain_spans:
        logger.info(f"Found {len(uncertain_spans)} uncertain spans")
    return ProcessGazeResponse(uncertainSpans=uncertain_spans)

@router.post("/verify_span", response_model=VerifySpanResponse)
async def verify_span(request: VerifySpanRequest):
    logger.info(f"Verifying span: '{request.spanText}'")
    result = await gemini_service.verify_span(request.spanText, request.context)
    logger.info(f"Verification result: {result.verdict}")
    return result

@router.get("/eye_tracker_status", response_model=EyeTrackerStatusResponse)
async def eye_tracker_status():
    """Check if eye tracker is connected and available"""
    status = tobii_service.get_connection_status()
    logger.info(f"Eye tracker status: {status}")
    return EyeTrackerStatusResponse(**status)


