from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey, JSON, Index
)
from sqlalchemy.orm import relationship, declarative_base

Base = declarative_base()


class Session(Base):
    """Represents a user session with the application."""
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(100), unique=True, index=True, nullable=False)
    participant_id = Column(String(100), index=True)  # For user studies
    start_time = Column(DateTime, default=datetime.utcnow, nullable=False)
    end_time = Column(DateTime)
    eye_tracker_model = Column(String(100))
    eye_tracker_serial = Column(String(100))
    notes = Column(Text)
    session_metadata = Column(JSON)  # For flexible additional data

    # Relationships
    gaze_events = relationship("GazeEvent", back_populates="session", cascade="all, delete-orphan")
    text_generations = relationship("TextGeneration", back_populates="session", cascade="all, delete-orphan")
    verifications = relationship("Verification", back_populates="session", cascade="all, delete-orphan")
    interactions = relationship("UserInteraction", back_populates="session", cascade="all, delete-orphan")


class GazeEvent(Base):
    """Stores individual gaze data points from eye tracker."""
    __tablename__ = "gaze_events"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(Float, nullable=False, index=True)  # Microseconds since epoch
    
    # Normalized coordinates (0-1)
    x = Column(Float, nullable=False)
    y = Column(Float, nullable=False)
    
    # Screen pixel coordinates
    screen_x = Column(Float)
    screen_y = Column(Float)
    
    # Eye tracking quality metrics
    left_validity = Column(Boolean)
    right_validity = Column(Boolean)
    
    # Mapped text span (if available)
    span_id = Column(String(50), index=True)
    span_text = Column(Text)
    
    # Additional raw data
    raw_data = Column(JSON)

    # Relationship
    session = relationship("Session", back_populates="gaze_events")
    
    # Composite index for efficient session + span queries
    __table_args__ = (
        Index('idx_session_span', 'session_id', 'span_id'),
        Index('idx_session_timestamp', 'session_id', 'timestamp'),
    )


class TextGeneration(Base):
    """Stores generated text and prompts."""
    __tablename__ = "text_generations"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    prompt = Column(Text, nullable=False)
    generated_text = Column(Text, nullable=False)
    model_name = Column(String(100))
    
    # For tracking which text the user is reading
    is_active = Column(Boolean, default=True, index=True)

    # Relationship
    session = relationship("Session", back_populates="text_generations")


class Verification(Base):
    """Stores verification results for text spans."""
    __tablename__ = "verifications"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    text_generation_id = Column(Integer, ForeignKey("text_generations.id", ondelete="SET NULL"), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    span_id = Column(String(50), index=True)
    span_text = Column(Text, nullable=False)
    context = Column(Text)
    
    # Verification results
    verdict = Column(String(50), nullable=False)  # Supported, Contradicted, Unclear
    explanation = Column(Text)
    search_entry_point = Column(Text)
    
    # Sources as JSON
    sources = Column(JSON)
    
    # Trigger information
    triggered_by = Column(String(50))  # "dwell", "regression", "manual"
    dwell_time_ms = Column(Float)
    
    # User feedback (if collected)
    user_agreed = Column(Boolean)
    user_feedback = Column(Text)

    # Relationship
    session = relationship("Session", back_populates="verifications")
    text_generation = relationship("TextGeneration", backref="verifications")
    
    # Composite index for efficient queries
    __table_args__ = (
        Index('idx_verification_session_verdict', 'session_id', 'verdict'),
        Index('idx_verification_session_span', 'session_id', 'span_id'),
    )


class UserInteraction(Base):
    """Stores user interactions for behavioral analysis."""
    __tablename__ = "user_interactions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    interaction_type = Column(String(50), nullable=False, index=True)  # click, hover, scroll, etc.
    span_id = Column(String(50), index=True)
    
    # Interaction details
    details = Column(JSON)
    
    # Client-side timing
    client_timestamp = Column(Float)

    # Relationship
    session = relationship("Session", back_populates="interactions")


class GazeMetrics(Base):
    """Aggregated gaze metrics per span for analysis."""
    __tablename__ = "gaze_metrics"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    span_id = Column(String(50), nullable=False, index=True)
    
    # Aggregated metrics
    total_dwell_time_ms = Column(Float, default=0.0)
    fixation_count = Column(Integer, default=0)
    entry_count = Column(Integer, default=0)  # Number of times user looked at this span
    regression_count = Column(Integer, default=0)  # Re-reading events
    
    # Timestamps
    first_fixation = Column(DateTime)
    last_fixation = Column(DateTime)
    
    # Uncertainty score
    uncertainty_score = Column(Float)
    uncertainty_reason = Column(String(200))
    
    # Whether verification was triggered
    verification_triggered = Column(Boolean, default=False, index=True)
    
    # Relationship
    session = relationship("Session", backref="metrics")
    
    # Composite index for efficient queries
    __table_args__ = (
        Index('idx_session_span_unique', 'session_id', 'span_id', unique=True),
        Index('idx_uncertainty_score', 'session_id', 'uncertainty_score'),
    )


class QuestionnaireResponse(Base):
    """Stores questionnaire responses per trial.

    Captures participant judgments after reading each AI answer.
    """
    __tablename__ = "questionnaire_responses"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    trial_id = Column(String(100), nullable=False, index=True)
    q1_contains_errors = Column(String(10), nullable=False)  # yes|no|unsure
    q2_confidence = Column(Integer, nullable=False)  # 1..5
    q3_extent = Column(String(30))  # optional categorical

    started_at_ms = Column(Float)
    finished_reading_at_ms = Column(Float)
    submitted_at_ms = Column(Float)

    # Relationship
    session = relationship("Session", backref="questionnaire_responses")

    __table_args__ = (
        Index('idx_session_trial', 'session_id', 'trial_id'),
    )


class Fixation(Base):
    """Stores detected fixation events from preprocessed gaze data."""
    __tablename__ = "fixations"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Timing
    start_time = Column(Float, nullable=False, index=True)  # microseconds since epoch
    end_time = Column(Float, nullable=False)  # microseconds since epoch
    duration = Column(Float, nullable=False)  # milliseconds
    
    # Position (normalized 0-1)
    x = Column(Float, nullable=False)
    y = Column(Float, nullable=False)
    
    # Screen coordinates (pixels)
    screen_x = Column(Float)
    screen_y = Column(Float)
    
    # Quality metrics
    point_count = Column(Integer, default=0)  # number of raw gaze points in fixation
    dispersion = Column(Float)  # spatial dispersion
    
    # Mapped text span (if available)
    span_id = Column(String(50), index=True)
    
    # Relationship
    session = relationship("Session", backref="fixations")
    
    __table_args__ = (
        Index('idx_fixation_session_time', 'session_id', 'start_time'),
        Index('idx_fixation_session_span', 'session_id', 'span_id'),
    )


class Saccade(Base):
    """Stores detected saccade events from preprocessed gaze data."""
    __tablename__ = "saccades"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Timing
    start_time = Column(Float, nullable=False, index=True)  # microseconds since epoch
    end_time = Column(Float, nullable=False)  # microseconds since epoch
    duration = Column(Float, nullable=False)  # milliseconds
    
    # Start position (normalized 0-1)
    start_x = Column(Float, nullable=False)
    start_y = Column(Float, nullable=False)
    
    # End position (normalized 0-1)
    end_x = Column(Float, nullable=False)
    end_y = Column(Float, nullable=False)
    
    # Saccade characteristics
    amplitude = Column(Float, nullable=False)  # degrees of visual angle
    velocity = Column(Float, nullable=False)  # degrees/second
    
    # Relationship
    session = relationship("Session", backref="saccades")
    
    __table_args__ = (
        Index('idx_saccade_session_time', 'session_id', 'start_time'),
    )


class TrialQualityMetrics(Base):
    """Stores quality metrics for gaze data trials."""
    __tablename__ = "trial_quality_metrics"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(String(100), index=True)  # Optional trial identifier
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Quality metrics
    total_samples = Column(Integer, nullable=False)
    valid_samples = Column(Integer, nullable=False)
    missing_percentage = Column(Float, nullable=False)
    mean_calibration_error = Column(Float)  # degrees
    
    # Trial validity
    is_valid = Column(Boolean, nullable=False, index=True)
    rejection_reason = Column(String(200))
    
    # Fixation/saccade counts
    fixation_count = Column(Integer)
    saccade_count = Column(Integer)
    
    # Relationship
    session = relationship("Session", backref="trial_quality_metrics")
    
    __table_args__ = (
        Index('idx_quality_session_trial', 'session_id', 'trial_id'),
    )
