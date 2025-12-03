from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
import logging
import uuid

from app.database.models import (
    Session as SessionModel,
    GazeEvent,
    TextGeneration,
    Verification,
    UserInteraction,
    GazeMetrics
)

logger = logging.getLogger(__name__)


class DatabaseService:
    """Service for managing gaze tracking data persistence."""
    
    def create_session(
        self,
        db: Session,
        participant_id: Optional[str] = None,
        eye_tracker_model: Optional[str] = None,
        eye_tracker_serial: Optional[str] = None,
        session_metadata: Optional[Dict[str, Any]] = None
    ) -> SessionModel:
        """Create a new user session.
        
        Args:
            db: Database session
            participant_id: Optional participant identifier for user studies
            eye_tracker_model: Eye tracker device model
            eye_tracker_serial: Eye tracker serial number
            session_metadata: Additional session metadata
            
        Returns:
            Created Session object
        """
        session_id = str(uuid.uuid4())
        session = SessionModel(
            session_id=session_id,
            participant_id=participant_id,
            eye_tracker_model=eye_tracker_model,
            eye_tracker_serial=eye_tracker_serial,
            session_metadata=session_metadata or {}
        )
        db.add(session)
        db.commit()
        db.refresh(session)
        logger.info(f"Created session: {session_id}")
        return session
    
    def end_session(self, db: Session, session_id: int, notes: Optional[str] = None):
        """Mark a session as ended.
        
        Args:
            db: Database session
            session_id: Session ID to end
            notes: Optional notes about the session
        """
        session = db.query(SessionModel).filter(
            SessionModel.id == session_id
        ).first()
        if session:
            session.end_time = datetime.utcnow()
            if notes:
                session.notes = notes
            db.commit()
            logger.info(f"Ended session: {session_id}")
    
    def save_gaze_event(
        self,
        db: Session,
        session_id: int,
        timestamp: float,
        x: float,
        y: float,
        screen_x: Optional[float] = None,
        screen_y: Optional[float] = None,
        left_validity: Optional[bool] = None,
        right_validity: Optional[bool] = None,
        span_id: Optional[str] = None,
        span_text: Optional[str] = None,
        raw_data: Optional[Dict[str, Any]] = None
    ) -> GazeEvent:
        """Save a single gaze event.
        
        Args:
            db: Database session
            session_id: Session ID
            timestamp: Event timestamp in microseconds
            x, y: Normalized gaze coordinates (0-1)
            screen_x, screen_y: Screen pixel coordinates
            left_validity, right_validity: Eye tracking validity
            span_id: ID of text span being gazed at
            span_text: Text content of the span
            raw_data: Additional raw gaze data
            
        Returns:
            Created GazeEvent object
        """
        event = GazeEvent(
            session_id=session_id,
            timestamp=timestamp,
            x=x,
            y=y,
            screen_x=screen_x,
            screen_y=screen_y,
            left_validity=left_validity,
            right_validity=right_validity,
            span_id=span_id,
            span_text=span_text,
            raw_data=raw_data or {}
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event
    
    def save_gaze_events_bulk(
        self,
        db: Session,
        session_id: int,
        events: List[Dict[str, Any]]
    ) -> int:
        """Save multiple gaze events in bulk.
        
        Args:
            db: Database session
            session_id: Session ID
            events: List of event dictionaries
            
        Returns:
            Number of events saved
        """
        gaze_events = [
            GazeEvent(session_id=session_id, **event)
            for event in events
        ]
        db.bulk_save_objects(gaze_events)
        db.commit()
        logger.info(f"Saved {len(gaze_events)} gaze events for session {session_id}")
        return len(gaze_events)
    
    def save_text_generation(
        self,
        db: Session,
        session_id: int,
        prompt: str,
        generated_text: str,
        model_name: Optional[str] = None
    ) -> TextGeneration:
        """Save a text generation event.
        
        Args:
            db: Database session
            session_id: Session ID
            prompt: User's prompt
            generated_text: AI-generated text
            model_name: Name of the model used
            
        Returns:
            Created TextGeneration object
        """
        # Mark previous generations as inactive
        db.query(TextGeneration).filter(
            TextGeneration.session_id == session_id,
            TextGeneration.is_active == True
        ).update({"is_active": False})
        
        generation = TextGeneration(
            session_id=session_id,
            prompt=prompt,
            generated_text=generated_text,
            model_name=model_name,
            is_active=True
        )
        db.add(generation)
        db.commit()
        db.refresh(generation)
        logger.info(f"Saved text generation for session {session_id}")
        return generation
    
    def save_verification(
        self,
        db: Session,
        session_id: int,
        span_id: str,
        span_text: str,
        context: str,
        verdict: str,
        explanation: Optional[str] = None,
        search_entry_point: Optional[str] = None,
        sources: Optional[List[Dict[str, Any]]] = None,
        triggered_by: Optional[str] = None,
        dwell_time_ms: Optional[float] = None,
        text_generation_id: Optional[int] = None
    ) -> Verification:
        """Save a verification result.
        
        Args:
            db: Database session
            session_id: Session ID
            span_id: ID of verified span
            span_text: Text content of the span
            context: Surrounding context
            verdict: Verification verdict (Supported/Contradicted/Unclear)
            explanation: Explanation of the verdict
            search_entry_point: Search query used
            sources: List of retrieved sources
            triggered_by: How verification was triggered (dwell/regression/manual)
            dwell_time_ms: Dwell time in milliseconds
            text_generation_id: ID of the associated text generation
            
        Returns:
            Created Verification object
        """
        # If no text_generation_id provided, try to get the active one
        if text_generation_id is None:
            active_gen = db.query(TextGeneration).filter(
                TextGeneration.session_id == session_id,
                TextGeneration.is_active == True
            ).first()
            if active_gen:
                text_generation_id = active_gen.id
        
        verification = Verification(
            session_id=session_id,
            text_generation_id=text_generation_id,
            span_id=span_id,
            span_text=span_text,
            context=context,
            verdict=verdict,
            explanation=explanation,
            search_entry_point=search_entry_point,
            sources=sources or [],
            triggered_by=triggered_by,
            dwell_time_ms=dwell_time_ms
        )
        db.add(verification)
        db.commit()
        db.refresh(verification)
        logger.info(f"Saved verification for span {span_id} in session {session_id}")
        return verification
    
    def save_user_interaction(
        self,
        db: Session,
        session_id: int,
        interaction_type: str,
        span_id: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        client_timestamp: Optional[float] = None
    ) -> UserInteraction:
        """Save a user interaction event.
        
        Args:
            db: Database session
            session_id: Session ID
            interaction_type: Type of interaction (click, hover, scroll, etc.)
            span_id: Associated span ID
            details: Additional interaction details
            client_timestamp: Client-side timestamp
            
        Returns:
            Created UserInteraction object
        """
        interaction = UserInteraction(
            session_id=session_id,
            interaction_type=interaction_type,
            span_id=span_id,
            details=details or {},
            client_timestamp=client_timestamp
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
        return interaction
    
    def update_gaze_metrics(
        self,
        db: Session,
        session_id: int,
        span_id: str,
        total_dwell_time_ms: float,
        fixation_count: int,
        entry_count: int,
        regression_count: int = 0,
        uncertainty_score: Optional[float] = None,
        uncertainty_reason: Optional[str] = None,
        verification_triggered: bool = False
    ) -> GazeMetrics:
        """Update or create aggregated gaze metrics for a span.
        
        Args:
            db: Database session
            session_id: Session ID
            span_id: Span ID
            total_dwell_time_ms: Total dwell time in milliseconds
            fixation_count: Number of fixations
            entry_count: Number of times span was entered
            regression_count: Number of regressions
            uncertainty_score: Calculated uncertainty score
            uncertainty_reason: Reason for uncertainty
            verification_triggered: Whether verification was triggered
            
        Returns:
            GazeMetrics object
        """
        metrics = db.query(GazeMetrics).filter(
            GazeMetrics.session_id == session_id,
            GazeMetrics.span_id == span_id
        ).first()
        
        if metrics:
            metrics.total_dwell_time_ms = total_dwell_time_ms
            metrics.fixation_count = fixation_count
            metrics.entry_count = entry_count
            metrics.regression_count = regression_count
            metrics.uncertainty_score = uncertainty_score
            metrics.uncertainty_reason = uncertainty_reason
            metrics.verification_triggered = verification_triggered
            metrics.last_fixation = datetime.utcnow()
        else:
            metrics = GazeMetrics(
                session_id=session_id,
                span_id=span_id,
                total_dwell_time_ms=total_dwell_time_ms,
                fixation_count=fixation_count,
                entry_count=entry_count,
                regression_count=regression_count,
                uncertainty_score=uncertainty_score,
                uncertainty_reason=uncertainty_reason,
                verification_triggered=verification_triggered,
                first_fixation=datetime.utcnow(),
                last_fixation=datetime.utcnow()
            )
            db.add(metrics)
        
        db.commit()
        db.refresh(metrics)
        return metrics
    
    def get_session_by_id(self, db: Session, session_id: int) -> Optional[SessionModel]:
        """Get session by numeric primary key ID.
        
        Args:
            db: Database session
            session_id: Numeric session primary key ID
            
        Returns:
            Session object or None
        """
        return db.query(SessionModel).filter(
            SessionModel.id == session_id
        ).first()
    
    def get_session_gaze_events(
        self,
        db: Session,
        session_id: int,
        limit: Optional[int] = None
    ) -> List[GazeEvent]:
        """Get gaze events for a session.
        
        Args:
            db: Database session
            session_id: Session ID
            limit: Optional limit on number of events
            
        Returns:
            List of GazeEvent objects
        """
        query = db.query(GazeEvent).filter(
            GazeEvent.session_id == session_id
        ).order_by(GazeEvent.timestamp)
        
        if limit:
            query = query.limit(limit)
        
        return query.all()
    
    def get_session_verifications(
        self,
        db: Session,
        session_id: int
    ) -> List[Verification]:
        """Get all verifications for a session.
        
        Args:
            db: Database session
            session_id: Session ID
            
        Returns:
            List of Verification objects
        """
        return db.query(Verification).filter(
            Verification.session_id == session_id
        ).order_by(Verification.timestamp).all()
    
    def get_session_metrics(
        self,
        db: Session,
        session_id: int
    ) -> List[GazeMetrics]:
        """Get all gaze metrics for a session.
        
        Args:
            db: Database session
            session_id: Session ID
            
        Returns:
            List of GazeMetrics objects
        """
        return db.query(GazeMetrics).filter(
            GazeMetrics.session_id == session_id
        ).all()


# Global database service instance
db_service = DatabaseService()
