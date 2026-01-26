from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from sqlalchemy import func, inspect
from typing import List
import numpy as np
from datetime import datetime
from app.models.schemas import (
    GenerateTextRequest, GenerateTextResponse,
    VerifySpanRequest, VerifySpanResponse,
    EyeTrackerStatusResponse,
    PreprocessGazeRequest, PreprocessGazeResponse,
    FixationSchema, QualityMetricsSchema,
    RawGazePointSchema,
    UserGazeExportSchema
)
from app.models.db_schemas import (
    SessionCreate, SessionResponse, SessionEndRequest,
    SessionDataExport, VerificationExport, GazeMetricsExport,
    UpdateUserFeedbackRequest, BulkGazeEventsRequest, GazeEventIn,
    QuestionnaireSubmitRequest,
    TrialCompleteRequest,
    TopicSelectionSubmitRequest,
    ConsentSubmitRequest,
    ConsentSubmitResponse,
    DemographicsSubmitRequest,
    DemographicsSubmitResponse,
    PostSurveySubmitRequest,
    PostSurveySubmitResponse
)
from app.services.gemini_service import gemini_service
from app.services.tobii_service import tobii_service
from app.services.preprocessing_service import PreprocessingService
from app.database.database import get_db, get_consent_db
from app.database.consent_models import ConsentSignature
from app.database.service import db_service
from app.database.models import (
    GazeEvent, Verification, GazeMetrics, Session as SessionModel,
    QuestionnaireResponse as QuestionnaireModel,
    QuestionnaireGazeData,
    TrialGazePoint,
    TopicSelection as TopicSelectionModel,
    Consent as ConsentModel,
    Demographics as DemographicsModel,
    PostSurvey as PostSurveyModel
)
from app.config.settings import GEMINI_MODEL_NAME, PII_API_KEY

import os

import logging

logger = logging.getLogger(__name__)

router = APIRouter()


def require_pii_api_key(x_api_key: str = Header(default=None)):
    """Lightweight API-key check to guard PII-bearing endpoints."""
    if not PII_API_KEY:
        # Allow unauthenticated calls when no key is configured (local/dev).
        return
    if x_api_key != PII_API_KEY:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing API key")


@router.get("/admin/db_status", dependencies=[Depends(require_pii_api_key)])
def db_status(db: Session = Depends(get_db)):
    """Debug endpoint to validate DB connectivity and required table presence.

    Helpful when tables appear "missing" in Supabase/SQLite due to connecting to a different DB.
    """
    bind = db.get_bind()
    inspector = inspect(bind)
    required_tables = [
        "sessions",
        "gaze_events",
        "trial_gaze_points",
        "trial_gaze_data",
        "trial_quality_metrics",
        "fixations",
        "saccades",
        "user_gaze_data",
    ]
    missing = [t for t in required_tables if not inspector.has_table(t)]

    try:
        database_url = bind.url.render_as_string(hide_password=True)
    except Exception:
        database_url = str(getattr(bind, "url", "<unknown>"))

    return {
        "database_url": database_url,
        "missing_required_tables": missing,
        "tables": sorted(inspector.get_table_names()),
    }


@router.post("/experiment/consent", response_model=ConsentSubmitResponse, dependencies=[Depends(require_pii_api_key)])
def submit_consent(
    request: ConsentSubmitRequest,
    db: Session = Depends(get_db),
    consent_db: Session = Depends(get_consent_db),
):
    """Persist pre-questionnaire consent.

    Stores:
    - consent_flags/future_share/consent_date in main DB (non-PII)
    - signature in consent DB (PII)
    """
    session = db_service.get_session_by_id(db, request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # 1) Upsert signature in consent DB (PII)
    try:
        existing_sig = consent_db.query(ConsentSignature).filter_by(session_id=request.session_id).first()
        if existing_sig:
            existing_sig.signature = request.signature
            existing_sig.updated_at = datetime.utcnow()
        else:
            consent_db.add(ConsentSignature(session_id=request.session_id, signature=request.signature))
        consent_db.commit()
    except Exception as e:
        consent_db.rollback()
        logger.error("Failed to save consent signature: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to save consent signature")

    # 2) Upsert consent flags in main DB (non-PII)
    try:
        existing = db.query(ConsentModel).filter_by(session_id=request.session_id).first()
        if existing:
            existing.consent_flags = request.consent_flags
            existing.future_share = request.future_share
            existing.consent_date = request.consent_date
            existing.updated_at = datetime.utcnow()
            db.commit()
            db.refresh(existing)
            return ConsentSubmitResponse(message="Consent updated", id=existing.id)

        record = ConsentModel(
            session_id=request.session_id,
            consent_flags=request.consent_flags,
            future_share=request.future_share,
            consent_date=request.consent_date,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return ConsentSubmitResponse(message="Consent saved", id=record.id)
    except Exception as e:
        db.rollback()
        logger.error("Failed to save consent flags: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to save consent")


@router.post(
    "/experiment/demographics",
    response_model=DemographicsSubmitResponse,
    dependencies=[Depends(require_pii_api_key)],
)
def submit_demographics(
    request: DemographicsSubmitRequest,
    db: Session = Depends(get_db),
):
    session = db_service.get_session_by_id(db, request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    try:
        existing = db.query(DemographicsModel).filter_by(session_id=request.session_id).first()
        if existing:
            for field, value in request.model_dump(exclude={"session_id"}).items():
                setattr(existing, field, value)
            db.commit()
            db.refresh(existing)
            return DemographicsSubmitResponse(message="Demographics updated", id=existing.id)

        record = DemographicsModel(session_id=request.session_id, **request.model_dump(exclude={"session_id"}))
        db.add(record)
        db.commit()
        db.refresh(record)
        return DemographicsSubmitResponse(message="Demographics saved", id=record.id)
    except Exception as e:
        db.rollback()
        logger.error("Failed to save demographics: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to save demographics")


@router.post(
    "/experiment/post_survey",
    response_model=PostSurveySubmitResponse,
    dependencies=[Depends(require_pii_api_key)],
)
def submit_post_survey(
    request: PostSurveySubmitRequest,
    db: Session = Depends(get_db),
):
    session = db_service.get_session_by_id(db, request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    try:
        existing = db.query(PostSurveyModel).filter_by(session_id=request.session_id).first()
        if existing:
            for field, value in request.model_dump(exclude={"session_id"}).items():
                setattr(existing, field, value)
            db.commit()
            db.refresh(existing)
            return PostSurveySubmitResponse(message="Post-survey updated", id=existing.id)

        record = PostSurveyModel(session_id=request.session_id, **request.model_dump(exclude={"session_id"}))
        db.add(record)
        db.commit()
        db.refresh(record)
        return PostSurveySubmitResponse(message="Post-survey saved", id=record.id)
    except Exception as e:
        db.rollback()
        logger.error("Failed to save post-survey: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to save post-survey")

@router.get("/")
async def root():
    """Root endpoint showing available API endpoints"""
    return {
        "message": "Gaze-Based LLM Hallucination Detection API",
        "version": "1.0.0",
        "endpoints": {
            "health": "/api/health",
            "generate_text": "/api/generate_text",
            "verify_span": "/api/verify_span",
            "eye_tracker_status": "/api/eye_tracker_status",
            "websocket": "/ws/gaze",
            "sessions": "/api/sessions",
            "session_data": "/api/sessions/{session_id}/data"
        },
        "status": "running"
    }

@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "backend"}

@router.post("/generate_text", response_model=GenerateTextResponse)
async def generate_text(request: GenerateTextRequest, db: Session = Depends(get_db)):
    logger.info(f"Received generate_text request. Prompt length: {len(request.prompt) if request.prompt else 0}")
    text = await gemini_service.generate_text(request.prompt)
    logger.info(f"Generated text length: {len(text)}")
    
    # Save text generation to database if we have an active session
    session_id = tobii_service.get_current_session_id()
    if session_id:
        db_service.save_text_generation(
            db=db,
            session_id=session_id,
            prompt=request.prompt or "No prompt provided",
            generated_text=text,
            model_name=GEMINI_MODEL_NAME
        )
        logger.info(f"Saved text generation to session {session_id}")
    else:
        logger.warning("No active session - text generation not saved to database")
    
    return GenerateTextResponse(text=text)

@router.post("/verify_span", response_model=VerifySpanResponse)
async def verify_span(request: VerifySpanRequest, db: Session = Depends(get_db)):
    logger.info(f"Verifying span: '{request.spanText}'")
    result = await gemini_service.verify_span(request.spanText, request.context)
    logger.info(f"Verification result: {result.verdict}")
    
    # Save verification to database if we have an active session
    session_id = tobii_service.get_current_session_id()
    if session_id:
        # Use provided span_id or generate one
        span_id = request.spanId
        if not span_id:
            import hashlib
            span_id = hashlib.md5(request.spanText.encode()).hexdigest()[:12]
        
        db_service.save_verification(
            db=db,
            session_id=session_id,
            span_id=span_id,
            span_text=request.spanText,
            context=request.context,
            verdict=result.verdict,
            explanation=result.explanation,
            search_entry_point=result.searchEntryPoint,
            sources=[s.model_dump() for s in result.sources],
            triggered_by=request.triggeredBy or "manual",
            dwell_time_ms=request.dwellTimeMs
        )
        logger.info(f"Saved verification to session {session_id}")
    else:
        logger.warning("No active session - verification not saved to database")
    
    return result

@router.get("/eye_tracker_status", response_model=EyeTrackerStatusResponse)
async def eye_tracker_status():
    """Check if eye tracker is connected and available"""
    status = tobii_service.get_connection_status()
    logger.info(f"Eye tracker status: {status}")
    return EyeTrackerStatusResponse(**status)

@router.post("/sessions", response_model=SessionResponse)
def create_session(
    request: SessionCreate,
    db: Session = Depends(get_db)
):
    """Create a new user session and return session info."""
    try:
        # Get eye tracker info for session metadata
        eye_info = tobii_service.get_eye_tracker_info()
        session = db_service.create_session(
            db,
            participant_id=request.participant_id,
            eye_tracker_model=eye_info.get("model"),
            eye_tracker_serial=eye_info.get("serial_number"),
            session_metadata=request.session_metadata,
        )

        # Set session for Tobii service
        tobii_service.set_session(session.id)
        return session
    except Exception as e:
        logger.error("Failed to create session", exc_info=True)
        # Avoid leaking internals by default; allow opt-in for debugging.
        if os.getenv("SHOW_INTERNAL_ERRORS") == "1":
            raise HTTPException(status_code=500, detail=f"Failed to create session: {type(e).__name__}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create session")

@router.post("/sessions/{session_id}/end")
def end_session(session_id: int, request: SessionEndRequest, db: Session = Depends(get_db)):
    """End a user session and flush gaze data."""
    db_service.end_session(db, session_id, notes=request.notes)
    tobii_service.set_session(None)
    return {"message": f"Session {session_id} ended."}

@router.get("/sessions/{session_id}/data", response_model=SessionDataExport)
def export_session_data(session_id: int, db: Session = Depends(get_db)):
    """Export all data for a session (gaze, verifications, metrics)."""
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    verifications = db_service.get_session_verifications(db, session_id)
    metrics = db_service.get_session_metrics(db, session_id)
    gaze_events_count = db.query(GazeEvent).filter_by(session_id=session_id).count()
    return SessionDataExport(
        session=session,
        gaze_events_count=gaze_events_count,
        verifications=[VerificationExport.model_validate(v) for v in verifications],
        metrics=[GazeMetricsExport.model_validate(m) for m in metrics]
    )

@router.get("/sessions/{session_id}/text_generations")
def get_text_generations(session_id: int, db: Session = Depends(get_db)):
    """Get all text generations for a session."""
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    from app.database.models import TextGeneration as TextGenerationModel
    generations = db.query(TextGenerationModel).filter_by(
        session_id=session_id
    ).order_by(TextGenerationModel.timestamp).all()
    
    return [{
        "id": g.id,
        "timestamp": g.timestamp.isoformat(),
        "prompt": g.prompt,
        "generated_text": g.generated_text,
        "model_name": g.model_name,
        "is_active": g.is_active
    } for g in generations]

@router.get("/sessions/{session_id}/statistics")
def get_session_statistics(session_id: int, db: Session = Depends(get_db)):
    """Get statistical summary for a session."""
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Count various items
    gaze_count = db.query(GazeEvent).filter_by(session_id=session_id).count()
    verification_count = db.query(Verification).filter_by(session_id=session_id).count()
    metrics_count = db.query(GazeMetrics).filter_by(session_id=session_id).count()
    
    # Get verdict breakdown
    verdict_breakdown = db.query(
        Verification.verdict,
        func.count(Verification.id)
    ).filter_by(session_id=session_id).group_by(Verification.verdict).all()
    
    # Get average dwell times
    avg_dwell = db.query(
        func.avg(GazeMetrics.total_dwell_time_ms)
    ).filter_by(session_id=session_id).scalar() or 0
    
    # Get uncertain spans
    uncertain_spans = db.query(GazeMetrics).filter(
        GazeMetrics.session_id == session_id,
        GazeMetrics.uncertainty_score != None,
        GazeMetrics.uncertainty_score > 0.5
    ).count()
    
    return {
        "session_id": session_id,
        "session_uuid": session.session_id,
        "start_time": session.start_time.isoformat(),
        "end_time": session.end_time.isoformat() if session.end_time else None,
        "gaze_events": gaze_count,
        "verifications": verification_count,
        "spans_tracked": metrics_count,
        "verdict_breakdown": {v: c for v, c in verdict_breakdown},
        "average_dwell_time_ms": round(avg_dwell, 2),
        "uncertain_spans": uncertain_spans
    }

@router.get("/sessions", response_model=List[SessionResponse])
def list_sessions(db: Session = Depends(get_db)):
    """List recent sessions (most recent first)."""
    sessions = db.query(SessionModel).order_by(SessionModel.start_time.desc()).limit(100).all()
    return sessions

@router.get("/sessions/{session_id}", response_model=SessionResponse)
def get_session(session_id: int, db: Session = Depends(get_db)):
    """Get a single session by numeric id."""
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.get("/sessions/{session_id}/gaze_events", response_model=List[GazeEventIn])
def get_gaze_events(
    session_id: int,
    limit: int = 1000,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """Paginated retrieval of raw gaze events for a session."""
    q = db.query(GazeEvent).filter_by(session_id=session_id).order_by(GazeEvent.timestamp)
    if offset:
        q = q.offset(offset)
    if limit:
        q = q.limit(limit)
    events = q.all()
    # Map DB model to API schema
    return [
        GazeEventIn(
            timestamp=e.timestamp,
            x=e.x,
            y=e.y,
            screen_x=e.screen_x,
            screen_y=e.screen_y,
            left_validity=e.left_validity,
            right_validity=e.right_validity,
            span_id=e.span_id,
            span_text=e.span_text,
        ) for e in events
    ]

@router.post("/verifications/{verification_id}/feedback")
def update_verification_feedback(
    verification_id: int,
    request: UpdateUserFeedbackRequest,
    db: Session = Depends(get_db)
):
    """Update user feedback for a verification."""
    verification = db.query(Verification).filter_by(id=verification_id).first()
    if not verification:
        raise HTTPException(status_code=404, detail="Verification not found")
    verification.user_agreed = request.user_agreed
    verification.user_feedback = request.user_feedback
    db.commit()
    return {"message": "Feedback updated."}

@router.post("/sessions/{session_id}/gaze_events")
def ingest_gaze_events(
    session_id: int,
    request: BulkGazeEventsRequest,
    db: Session = Depends(get_db)
):
    """Manually ingest a batch of gaze events for testing or backfill.

    This bypasses the live Tobii stream and writes events directly.
    """
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Transform to dicts expected by bulk saver
    event_dicts = [
        {
            "timestamp": e.timestamp,
            "x": e.x,
            "y": e.y,
            "screen_x": e.screen_x,
            "screen_y": e.screen_y,
            "left_validity": e.left_validity,
            "right_validity": e.right_validity,
            "span_id": e.span_id,
            "span_text": e.span_text,
        }
        for e in request.events
    ]
    saved = db_service.save_gaze_events_bulk(db, session_id, event_dicts)
    return {"saved": saved}


@router.post("/experiment/questionnaire", dependencies=[Depends(require_pii_api_key)])
def submit_questionnaire(
    request: QuestionnaireSubmitRequest,
    db: Session = Depends(get_db)
):
    """Persist questionnaire responses for a trial.

    Creates a record bound to the current or provided session_id.
    Also stores questionnaire gaze data if provided.
    """
    try:
        logger.info(f"Received questionnaire submission for session {request.session_id}, trial {request.trial_id}")
        session = db_service.get_session_by_id(db, request.session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        record = QuestionnaireModel(
            session_id=request.session_id,
            trial_id=request.trial_id,
            # New
            q1_hallucinated=request.q1_hallucinated,
            q1_hallucinated_asked=request.q1_hallucinated_asked,
            trial_block=request.trial_block,
            q2_mental_demand=request.q2_mental_demand,
            started_at_ms=request.started_at_ms,
            finished_reading_at_ms=request.finished_reading_at_ms,
            submitted_at_ms=request.submitted_at_ms,
        )

        # Store combined trial gaze points (reading + in-trial questionnaire).
        # Prefer the new field; fall back to legacy questionnaire_gaze_points.
        gaze_points = request.trial_gaze_points or request.questionnaire_gaze_points
        if gaze_points:
            if len(gaze_points) > 0:
                logger.info(f"DEBUG: Gaze points count: {len(gaze_points)}")
                logger.info(f"DEBUG: First point keys: {gaze_points[0].keys()}")
                logger.info(f"DEBUG: First point target_id: {gaze_points[0].get('target_id')}")


            try:
                # Replace any previously stored points for this trial (e.g., if the
                # reading-period handler stored a subset earlier).
                db.query(TrialGazePoint).filter(
                    TrialGazePoint.session_id == request.session_id,
                    TrialGazePoint.trial_id == request.trial_id,
                ).delete(synchronize_session=False)

                points = [
                    TrialGazePoint(
                        session_id=request.session_id,
                        trial_id=request.trial_id,
                        timestamp=float(p.get("timestamp")),
                        x=float(p.get("x")),
                        y=float(p.get("y")),
                        left_validity=p.get("left_validity"),
                        right_validity=p.get("right_validity"),
                        target_id=p.get("target_id"),
                    )
                    for p in gaze_points
                    if p.get("timestamp") is not None and p.get("x") is not None and p.get("y") is not None
                ]
                if points:
                    db.bulk_save_objects(points)

                # Preprocess once per trial using the same full-trial buffer.
                # (No reading/questionnaire split; this replaces the legacy done_reading flow.)
                if points:
                    preprocessing_service = PreprocessingService(db)

                    start_ms = request.started_at_ms
                    end_ms = request.submitted_at_ms
                    if (start_ms is None or end_ms is None) and points:
                        ts = [p.timestamp for p in points]
                        if ts:
                            start_ms = start_ms or (min(ts) / 1000.0)
                            end_ms = end_ms or (max(ts) / 1000.0)

                    if start_ms is None or end_ms is None:
                        raise ValueError("Missing trial start/end timestamps for preprocessing")

                    raw_points = [
                        RawGazePointSchema(
                            timestamp=float(p.timestamp),
                            x=float(p.x),
                            y=float(p.y),
                            left_validity=bool(p.left_validity) if p.left_validity is not None else True,
                            right_validity=bool(p.right_validity) if p.right_validity is not None else True,
                            target_id=p.target_id,
                        )
                        for p in points
                    ]

                    preprocessing_service.process_trial_gaze_data(
                        session_id=request.session_id,
                        trial_id=request.trial_id,
                        reading_start_time_ms=float(start_ms),
                        reading_end_time_ms=float(end_ms),
                        gaze_points=raw_points,
                        velocity_threshold=100.0,
                        missing_threshold=0.4,
                    )
            except Exception as e:
                logger.error("Failed to store trial gaze points: %s", str(e), exc_info=True)
                raise HTTPException(status_code=500, detail="Error saving trial gaze points")

        db.add(record)
        db.commit()
        db.refresh(record)

        logger.info(f"Questionnaire saved successfully for session {request.session_id}, trial {request.trial_id}")
        return {"id": record.id, "message": "Questionnaire saved"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error saving questionnaire: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error saving questionnaire: {str(e)}")







@router.post("/experiment/topic_selection", dependencies=[Depends(require_pii_api_key)])
def submit_topic_selection(
    request: TopicSelectionSubmitRequest,
    db: Session = Depends(get_db)
):
    """Persist topic selection (normalized table)."""
    logger.info(f"Received topic selection for session {request.session_id}: {request.selected_topic_ids}")
    session = db_service.get_session_by_id(db, request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    existing = db.query(TopicSelectionModel).filter_by(session_id=request.session_id).first()
    if existing:
        existing.selected_topic_ids = request.selected_topic_ids
        db.commit()
        db.refresh(existing)
        logger.info(f"Topic selection updated for session {request.session_id}")
        return {"message": "Topic selection updated", "id": existing.id}
    else:
        record = TopicSelectionModel(
            session_id=request.session_id,
            selected_topic_ids=request.selected_topic_ids
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        logger.info(f"Topic selection saved successfully for session {request.session_id}")
        return {"message": "Topic selection saved", "id": record.id}







# Gaze Preprocessing Endpoints

@router.post("/preprocessing/gaze", response_model=PreprocessGazeResponse)
def preprocess_gaze_data(
    request: PreprocessGazeRequest,
    db: Session = Depends(get_db)
):
    """
    Preprocess raw gaze data into fixations and saccades.
    
    This endpoint:
    1. Removes blinks & lost tracking samples
    2. Converts raw gaze to fixations & saccades (Salvucci-Goldberg algorithm)
    3. Performs quality checks (rejects trials with >40% missing data)
    
    Returns quality metrics, detected fixations and saccades.
    """
    logger.info(f"Preprocessing {len(request.gaze_points)} gaze points for session {request.session_id}")
    
    preprocessing_service = PreprocessingService(db)
    
    try:
        result = preprocessing_service.preprocess_gaze_data(
            session_id=request.session_id,
            gaze_points=request.gaze_points,
            trial_id=request.trial_id,
            velocity_threshold=request.velocity_threshold,
            missing_threshold=request.missing_threshold,
            save_to_db=request.save_to_db
        )
        
        logger.info(f"Preprocessing complete: {result.message}")
        return result
        
    except ValueError as e:
        logger.error(f"Preprocessing error: {str(e)}")
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error during preprocessing: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error during preprocessing")


@router.get("/preprocessing/fixations/{session_id}", response_model=List[FixationSchema])
def get_session_fixations(
    session_id: str,
    start_time: float = None,
    end_time: float = None,
    db: Session = Depends(get_db)
):
    """
    Get all fixations for a session, optionally filtered by time range.
    
    Args:
        session_id: Session UUID
        start_time: Optional start time in microseconds
        end_time: Optional end time in microseconds
    
    Returns:
        List of detected fixations
    """
    logger.info(f"Fetching fixations for session {session_id}")
    
    preprocessing_service = PreprocessingService(db)
    fixations = preprocessing_service.get_fixations_for_session(
        session_id=session_id,
        start_time=start_time,
        end_time=end_time
    )
    
    logger.info(f"Found {len(fixations)} fixations")
    return fixations


@router.get("/preprocessing/quality/{session_id}", response_model=List[QualityMetricsSchema])
def get_session_quality_metrics(
    session_id: str,
    db: Session = Depends(get_db)
):
    """
    Get quality metrics for all preprocessing runs in a session.
    
    Returns:
        List of quality metrics for each trial/preprocessing run
    """
    logger.info(f"Fetching quality metrics for session {session_id}")
    
    preprocessing_service = PreprocessingService(db)
    metrics = preprocessing_service.get_quality_metrics_for_session(session_id)
    
    logger.info(f"Found {len(metrics)} quality metric records")
    return metrics


@router.post("/experiment/trial_complete", dependencies=[Depends(require_pii_api_key)])
def trial_complete(
    request: TrialCompleteRequest,
    db: Session = Depends(get_db)
):
    """Persist + preprocess a completed trial.

    This endpoint is used for trials that do not show an in-trial questionnaire.
    It stores the full-trial gaze buffer and runs fixation/saccade preprocessing once.
    """
    session = db_service.get_session_by_id(db, request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    gaze_points = request.trial_gaze_points or []
    if not gaze_points:
        return {"message": "Trial completed (no gaze points)", "saved_points": 0}

    # Replace any previously stored points for this trial
    db.query(TrialGazePoint).filter(
        TrialGazePoint.session_id == request.session_id,
        TrialGazePoint.trial_id == request.trial_id,
    ).delete(synchronize_session=False)

    points = [
        TrialGazePoint(
            session_id=request.session_id,
            trial_id=request.trial_id,
            timestamp=float(p.get("timestamp")),
            x=float(p.get("x")),
            y=float(p.get("y")),
            left_validity=p.get("left_validity"),
            right_validity=p.get("right_validity"),
            target_id=p.get("target_id"),
        )
        for p in gaze_points
        if p.get("timestamp") is not None and p.get("x") is not None and p.get("y") is not None
    ]
    if points:
        db.bulk_save_objects(points)

    try:
        preprocessing_service = PreprocessingService(db)

        start_ms = request.started_at_ms
        end_ms = request.submitted_at_ms
        if (start_ms is None or end_ms is None) and points:
            ts = [p.timestamp for p in points]
            if ts:
                start_ms = start_ms or (min(ts) / 1000.0)
                end_ms = end_ms or (max(ts) / 1000.0)

        if start_ms is None or end_ms is None:
            raise ValueError("Missing trial start/end timestamps for preprocessing")

        raw_points = [
            RawGazePointSchema(
                timestamp=float(p.timestamp),
                x=float(p.x),
                y=float(p.y),
                left_validity=bool(p.left_validity) if p.left_validity is not None else True,
                right_validity=bool(p.right_validity) if p.right_validity is not None else True,
                target_id=p.target_id,
            )
            for p in points
        ]

        preprocessing_service.process_trial_gaze_data(
            session_id=request.session_id,
            trial_id=request.trial_id,
            reading_start_time_ms=float(start_ms),
            reading_end_time_ms=float(end_ms),
            gaze_points=raw_points,
            velocity_threshold=100.0,
            missing_threshold=0.4,
        )
    except Exception as e:
        logger.error("Failed to preprocess trial gaze points: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Error preprocessing trial gaze points")

    db.commit()
    return {"message": "Trial completed", "saved_points": len(points)}


@router.get("/experiment/user_gaze_export/{session_id}", response_model=UserGazeExportSchema)
def export_user_gaze_data(
    session_id: int,
    db: Session = Depends(get_db)
):
    """
    Export aggregated user-level gaze data across all trials.
    
    Option B Implementation:
    - Aggregates gaze data from all completed trials
    - Provides user-level summary statistics
    - Includes trial-by-trial summaries
    
    Args:
        session_id: Database session ID
    
    Returns:
        UserGazeExportSchema with:
            - Aggregated user-level gaze metrics
            - Per-trial summaries
    """
    logger.info(f"Exporting user gaze data for session {session_id}")
    
    # Verify session exists
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        logger.error(f"Session {session_id} not found")
        raise HTTPException(status_code=404, detail="Session not found")
    
    try:
        preprocessing_service = PreprocessingService(db)
        
        # Get complete export
        export_data = preprocessing_service.get_user_gaze_export(session_id)
        
        logger.info(f"User gaze export for session {session_id}: {export_data.user_gaze_data.total_trials_completed} trials")
        
        return export_data
        
    except Exception as e:
        logger.error(f"Error exporting user gaze data for session {session_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Error exporting user gaze data")


@router.get("/experiment/user_gaze_stats/{session_id}")
def get_user_gaze_stats(
    session_id: int,
    db: Session = Depends(get_db)
):
    """
    Get current user-level gaze statistics (lightweight endpoint).
    
    Option B Implementation:
    - Returns aggregated statistics without detailed trial data
    - Useful for real-time progress tracking
    
    Args:
        session_id: Database session ID
    
    Returns:
        Quick summary of user-level gaze metrics
    """
    logger.info(f"Fetching user gaze stats for session {session_id}")
    
    # Verify session exists
    session = db_service.get_session_by_id(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    try:
        preprocessing_service = PreprocessingService(db)
        
        # Aggregate and return user data
        user_data = preprocessing_service.aggregate_user_gaze_data(session_id)
        
        return {
            "session_id": session_id,
            "total_trials_completed": user_data.total_trials_completed,
            "valid_trials": user_data.valid_trials,
            "total_reading_time_ms": user_data.total_reading_time_ms,
            "total_fixation_count": user_data.total_fixation_count,
            "mean_fixation_duration_ms": user_data.mean_fixation_duration_ms,
            "overall_missing_percentage": user_data.overall_missing_percentage
        }
        
    except Exception as e:
        logger.error(f"Error getting user gaze stats for session {session_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Error fetching user gaze stats")

    return metrics
