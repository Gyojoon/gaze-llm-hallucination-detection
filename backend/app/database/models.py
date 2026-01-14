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
    # Q1: Hallucination Type
    q1_type = Column(String(50), nullable=False)  # 'no' | 'factual_incorrectness' | 'invention' | 'irrelevant_output' | 'logical_contradiction'
    # Q2: Extent of Hallucination
    q2_extent = Column(String(50))  # 'small_detail' | 'some_parts' | 'about_half' | 'most_of_it' | 'almost_everything' | null (if Q1 is 'no')
    # Q3: Confidence
    q3_confidence = Column(Integer, nullable=False)  # 1..5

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


class TrialGazeData(Base):
    """
    Stores preprocessed gaze data for a single trial (reading period only).
    
    Collected when user clicks "Done Reading" button.
    Contains fixations, saccades, and quality metrics for just the reading phase.
    """
    __tablename__ = "trial_gaze_data"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(String(100), nullable=False, index=True)
    
    # Timing
    reading_start_time = Column(Float, nullable=False)  # microseconds since epoch
    reading_end_time = Column(Float, nullable=False)  # microseconds since epoch
    reading_duration_ms = Column(Float, nullable=False)
    
    # Raw gaze data for this trial (stored as JSON for flexibility)
    raw_gaze_count = Column(Integer, nullable=False, default=0)
    
    # Preprocessed fixations/saccades
    fixation_count = Column(Integer, nullable=False, default=0)
    saccade_count = Column(Integer, nullable=False, default=0)
    
    # Quality metrics
    total_samples = Column(Integer, nullable=False)
    valid_samples = Column(Integer, nullable=False)
    missing_percentage = Column(Float, nullable=False)
    is_valid = Column(Boolean, nullable=False, index=True)
    rejection_reason = Column(String(200))
    
    # Fixation statistics
    mean_fixation_duration_ms = Column(Float)
    total_fixation_time_ms = Column(Float)
    
    # Aggregated span metrics (JSON for flexibility)
    span_metrics = Column(JSON)  # {span_id: {dwell_time, fixation_count, entry_count}}
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationship
    session = relationship("Session", backref="trial_gaze_data")
    
    __table_args__ = (
        Index('idx_trial_gaze_session_trial', 'session_id', 'trial_id'),
        Index('idx_trial_gaze_valid', 'session_id', 'is_valid'),
    )


class QuestionnaireGazeData(Base):
    """
    Stores gaze data collected during questionnaire period (separate from reading period).
    
    Collected when user submits questionnaire ("Submit & Next Trial" button).
    Contains gaze points recorded while user answered the three questions.
    """
    __tablename__ = "questionnaire_gaze_data"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(String(100), nullable=False, index=True)
    
    # Timing - when questionnaire was displayed and submitted
    questionnaire_start_time = Column(Float, nullable=False)  # microseconds since epoch (when questionnaire appeared)
    questionnaire_end_time = Column(Float, nullable=False)  # microseconds since epoch (when submitted)
    questionnaire_duration_ms = Column(Float, nullable=False)
    
    # Raw gaze data count
    raw_gaze_count = Column(Integer, nullable=False, default=0)
    
    # Quality metrics
    total_samples = Column(Integer, nullable=False)
    valid_samples = Column(Integer, nullable=False)
    missing_percentage = Column(Float, nullable=False)
    
    # Simple statistics (no fixation detection needed for questionnaire period)
    mean_x = Column(Float)  # average gaze position
    mean_y = Column(Float)
    std_x = Column(Float)  # standard deviation (spread)
    std_y = Column(Float)
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationship
    session = relationship("Session", backref="questionnaire_gaze_data")
    
    __table_args__ = (
        Index('idx_questionnaire_gaze_session_trial', 'session_id', 'trial_id'),
    )


class UserGazeData(Base):
    """
    Stores aggregated gaze data at user/session level across all trials.
    
    Built up incrementally as trials are completed.
    Aggregates preprocessed gaze data from reading periods across all trials in a session.
    """
    __tablename__ = "user_gaze_data"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)
    
    # Aggregation info
    total_trials_completed = Column(Integer, nullable=False, default=0)
    valid_trials = Column(Integer, nullable=False, default=0)
    total_reading_time_ms = Column(Float, nullable=False, default=0.0)
    
    # Aggregated fixation/saccade statistics
    total_fixation_count = Column(Integer, nullable=False, default=0)
    total_saccade_count = Column(Integer, nullable=False, default=0)
    mean_fixation_duration_ms = Column(Float)
    overall_fixation_time_ms = Column(Float, nullable=False, default=0.0)
    
    # Overall quality metrics
    overall_missing_percentage = Column(Float, nullable=False, default=0.0)
    average_missing_percentage = Column(Float)
    
    # Aggregated span metrics across all trials (JSON)
    aggregated_span_metrics = Column(JSON)  # {span_id: {total_dwell_time, total_fixations, total_entries}}
    
    # User-level gaze statistics
    mean_fixation_amplitude = Column(Float)  # average saccade amplitude in degrees
    mean_saccade_velocity = Column(Float)  # average saccade velocity in deg/s
    
    # Last update
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False, onupdate=datetime.utcnow)
    
    # Relationship
    session = relationship("Session", backref="user_gaze_data", uselist=False)
    
    __table_args__ = (
        Index('idx_user_gaze_session', 'session_id'),
    )


class Demographics(Base):
    """
    Stores participant demographics for a session in a normalized table
    instead of embedding into `sessions.session_metadata`.
    """
    __tablename__ = "demographics"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)

    age = Column(Integer, nullable=False)
    gender = Column(String(50), nullable=False)

    education = Column(String(100), nullable=False)
    education_other = Column(String(200))
    field_of_study = Column(String(100), nullable=False)
    field_of_study_other = Column(String(200))
    occupation = Column(String(100))
    primary_language = Column(String(50))
    english_proficiency = Column(String(50))
    
    # Eye Tracking & Vision
    eye_tracker_experience = Column(String(50))
    vision_correction = Column(String(10))
    vision_correction_sphere = Column(String(50))
    vision_correction_cylinder = Column(String(50))
    vision_correction_axis = Column(String(50))
    
    color_blindness = Column(String(20))
    color_blindness_type = Column(String(100))
    
    eye_conditions = Column(JSON) # List of strings
    eye_conditions_other = Column(String(200))
    
    makeup = Column(String(20))
    makeup_other = Column(String(200))
    
    handedness = Column(String(20))
    handedness_other = Column(String(100))
    
    dominant_eye = Column(String(10))
    
    eye_color = Column(String(20))
    eye_color_other = Column(String(100))
    
    contacts_last_24h = Column(String(10))
    contacts_during_exp = Column(String(10))
    
    eye_condition_awareness = Column(String(10))
    eye_condition_name = Column(String(200))
    
    eye_operation = Column(String(10))
    eye_operation_name = Column(String(200))

    llm_usage_frequency = Column(String(50))
    ai_trust = Column(String(50))
    ai_hallucination_experience = Column(String(50))
    
    # Legacy / Aliased
    vision_conditions = Column(JSON)
    vision_condition_other = Column(String(200))
    privacy_consent = Column(Boolean, nullable=False)
    share_data_consent = Column(Boolean, nullable=False)
    summary_consent = Column(Boolean, nullable=True)
    consent_date = Column(String(50), nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("Session", backref="demographics", uselist=False)

    __table_args__ = (
        Index('idx_demographics_session_unique', 'session_id', unique=True),
    )


class PostSurvey(Base):
    """
    Stores post-experiment survey responses in a normalized table.
    Likert-style questions are stored as integers (1-5) when applicable.
    """
    __tablename__ = "post_surveys"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)

    instruction_clarity = Column(String(40), nullable=False)
    equipment_comfort = Column(String(40), nullable=False)
    task_flow = Column(String(40), nullable=False)
    task_confidence = Column(String(40), nullable=False)
    cognitive_load = Column(String(50), nullable=False)
    comments = Column(Text)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("Session", backref="post_survey", uselist=False)

    __table_args__ = (
        Index('idx_post_survey_session_unique', 'session_id', unique=True),
    )


class TopicSelection(Base):
    """
    Stores selected topic IDs per session.
    """
    __tablename__ = "topic_selections"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)
    selected_topic_ids = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("Session", backref="topic_selection", uselist=False)

    __table_args__ = (
        Index('idx_topic_selection_session_unique', 'session_id', unique=True),
    )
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
    # Q1: Hallucination Type
    q1_type = Column(String(50), nullable=False)  # 'no' | 'factual_incorrectness' | 'invention' | 'irrelevant_output' | 'logical_contradiction'
    # Q2: Extent of Hallucination
    q2_extent = Column(String(50))  # 'small_detail' | 'some_parts' | 'about_half' | 'most_of_it' | 'almost_everything' | null (if Q1 is 'no')
    # Q3: Confidence
    q3_confidence = Column(Integer, nullable=False)  # 1..5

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


class TrialGazeData(Base):
    """
    Stores preprocessed gaze data for a single trial (reading period only).
    
    Collected when user clicks "Done Reading" button.
    Contains fixations, saccades, and quality metrics for just the reading phase.
    """
    __tablename__ = "trial_gaze_data"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(String(100), nullable=False, index=True)
    
    # Timing
    reading_start_time = Column(Float, nullable=False)  # microseconds since epoch
    reading_end_time = Column(Float, nullable=False)  # microseconds since epoch
    reading_duration_ms = Column(Float, nullable=False)
    
    # Raw gaze data for this trial (stored as JSON for flexibility)
    raw_gaze_count = Column(Integer, nullable=False, default=0)
    
    # Preprocessed fixations/saccades
    fixation_count = Column(Integer, nullable=False, default=0)
    saccade_count = Column(Integer, nullable=False, default=0)
    
    # Quality metrics
    total_samples = Column(Integer, nullable=False)
    valid_samples = Column(Integer, nullable=False)
    missing_percentage = Column(Float, nullable=False)
    is_valid = Column(Boolean, nullable=False, index=True)
    rejection_reason = Column(String(200))
    
    # Fixation statistics
    mean_fixation_duration_ms = Column(Float)
    total_fixation_time_ms = Column(Float)
    
    # Aggregated span metrics (JSON for flexibility)
    span_metrics = Column(JSON)  # {span_id: {dwell_time, fixation_count, entry_count}}
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationship
    session = relationship("Session", backref="trial_gaze_data")
    
    __table_args__ = (
        Index('idx_trial_gaze_session_trial', 'session_id', 'trial_id'),
        Index('idx_trial_gaze_valid', 'session_id', 'is_valid'),
    )


class QuestionnaireGazeData(Base):
    """
    Stores gaze data collected during questionnaire period (separate from reading period).
    
    Collected when user submits questionnaire ("Submit & Next Trial" button).
    Contains gaze points recorded while user answered the three questions.
    """
    __tablename__ = "questionnaire_gaze_data"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_id = Column(String(100), nullable=False, index=True)
    
    # Timing - when questionnaire was displayed and submitted
    questionnaire_start_time = Column(Float, nullable=False)  # microseconds since epoch (when questionnaire appeared)
    questionnaire_end_time = Column(Float, nullable=False)  # microseconds since epoch (when submitted)
    questionnaire_duration_ms = Column(Float, nullable=False)
    
    # Raw gaze data count
    raw_gaze_count = Column(Integer, nullable=False, default=0)
    
    # Quality metrics
    total_samples = Column(Integer, nullable=False)
    valid_samples = Column(Integer, nullable=False)
    missing_percentage = Column(Float, nullable=False)
    
    # Simple statistics (no fixation detection needed for questionnaire period)
    mean_x = Column(Float)  # average gaze position
    mean_y = Column(Float)
    std_x = Column(Float)  # standard deviation (spread)
    std_y = Column(Float)
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationship
    session = relationship("Session", backref="questionnaire_gaze_data")
    
    __table_args__ = (
        Index('idx_questionnaire_gaze_session_trial', 'session_id', 'trial_id'),
    )


class UserGazeData(Base):
    """
    Stores aggregated gaze data at user/session level across all trials.
    
    Built up incrementally as trials are completed.
    Aggregates preprocessed gaze data from reading periods across all trials in a session.
    """
    __tablename__ = "user_gaze_data"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)
    
    # Aggregation info
    total_trials_completed = Column(Integer, nullable=False, default=0)
    valid_trials = Column(Integer, nullable=False, default=0)
    total_reading_time_ms = Column(Float, nullable=False, default=0.0)
    
    # Aggregated fixation/saccade statistics
    total_fixation_count = Column(Integer, nullable=False, default=0)
    total_saccade_count = Column(Integer, nullable=False, default=0)
    mean_fixation_duration_ms = Column(Float)
    overall_fixation_time_ms = Column(Float, nullable=False, default=0.0)
    
    # Overall quality metrics
    overall_missing_percentage = Column(Float, nullable=False, default=0.0)
    average_missing_percentage = Column(Float)
    
    # Aggregated span metrics across all trials (JSON)
    aggregated_span_metrics = Column(JSON)  # {span_id: {total_dwell_time, total_fixations, total_entries}}
    
    # User-level gaze statistics
    mean_fixation_amplitude = Column(Float)  # average saccade amplitude in degrees
    mean_saccade_velocity = Column(Float)  # average saccade velocity in deg/s
    
    # Last update
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False, onupdate=datetime.utcnow)
    
    # Relationship
    session = relationship("Session", backref="user_gaze_data", uselist=False)
    
    __table_args__ = (
        Index('idx_user_gaze_session', 'session_id'),
    )


class Demographics(Base):
    """
    Stores participant demographics for a session in a normalized table
    instead of embedding into `sessions.session_metadata`.
    """
    __tablename__ = "demographics"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)

    age = Column(Integer, nullable=False)
    gender = Column(String(50), nullable=False)

    education = Column(String(100), nullable=False)
    education_other = Column(String(200))
    field_of_study = Column(String(100), nullable=False)
    field_of_study_other = Column(String(200))
    english_proficiency = Column(String(50), nullable=False)
    llm_usage_frequency = Column(String(50), nullable=False)
    ai_trust = Column(String(50), nullable=False)
    ai_hallucination_experience = Column(String(50), nullable=False)
    vision_conditions = Column(JSON, nullable=False)
    vision_condition_other = Column(String(200))
    privacy_consent = Column(Boolean, nullable=False)
    share_data_consent = Column(Boolean, nullable=False)
    summary_consent = Column(Boolean, nullable=True)
    consent_date = Column(String(50), nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("Session", backref="demographics", uselist=False)

    __table_args__ = (
        Index('idx_demographics_session_unique', 'session_id', unique=True),
    )


class PostSurvey(Base):
    """
    Stores post-experiment survey responses in a normalized table.
    Likert-style questions are stored as integers (1-5) when applicable.
    """
    __tablename__ = "post_surveys"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)

    instruction_clarity = Column(String(40), nullable=False)
    equipment_comfort = Column(String(40), nullable=False)
    task_flow = Column(String(40), nullable=False)
    task_confidence = Column(String(40), nullable=False)
    cognitive_load = Column(String(50), nullable=False)
    comments = Column(Text)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("Session", backref="post_survey", uselist=False)

    __table_args__ = (
        Index('idx_post_survey_session_unique', 'session_id', unique=True),
    )


class TopicSelection(Base):
    """
    Stores selected topic IDs per session.
    """
    __tablename__ = "topic_selections"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)
    selected_topic_ids = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("Session", backref="topic_selection", uselist=False)

    __table_args__ = (
        Index('idx_topic_selection_session_unique', 'session_id', unique=True),
    )
