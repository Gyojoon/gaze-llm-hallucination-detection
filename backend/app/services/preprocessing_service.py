"""
Service layer for gaze data preprocessing.

Handles conversion between database models and preprocessing algorithms.
"""

from typing import List, Dict, Optional, Any
from sqlalchemy.orm import Session
from datetime import datetime
import numpy as np

from app.services.gaze_preprocessing import (
    GazePreprocessor, 
    RawGazePoint,
    Fixation as PreprocessFixation,
    Saccade as PreprocessSaccade,
)
from app.database import models
from app.models import schemas


def convert_numpy_types(obj: Any) -> Any:
    """Convert numpy types to native Python types for database storage.
    
    SQLAlchemy/psycopg2 can't serialize numpy types properly, so we convert
    numpy scalars to Python native types (int, float, etc.).
    """
    if isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    elif isinstance(obj, dict):
        return {k: convert_numpy_types(v) for k, v in obj.items()}
    elif isinstance(obj, (list, tuple)):
        return type(obj)(convert_numpy_types(item) for item in obj)
    return obj


class PreprocessingService:
    """Service for preprocessing gaze data and storing results."""
    
    def __init__(self, db: Session):
        self.db = db
        # Initialize with better defaults for noisy/jittery data
        self.preprocessor = GazePreprocessor(
            velocity_threshold=50.0,
            smoothing_window=5  # Smooth over 5 samples
        )
    
    def get_session_db_id(self, session_id: str) -> Optional[int]:
        """Get database ID for a session UUID."""
        session = self.db.query(models.Session).filter(
            models.Session.session_id == session_id
        ).first()
        return session.id if session else None
    
    def preprocess_gaze_data(
        self,
        session_id: str,
        gaze_points: List[schemas.RawGazePointSchema],
        trial_id: Optional[str] = None,
        velocity_threshold: float = 50.0,
        missing_threshold: float = 0.4,
        save_to_db: bool = True
    ) -> schemas.PreprocessGazeResponse:
        """
        Preprocess raw gaze data for a session.
        
        Args:
            session_id: Session UUID
            gaze_points: List of raw gaze points
            trial_id: Optional trial identifier
            velocity_threshold: Velocity threshold for fixation detection (deg/s)
                               Higher values (50-150) work better for noisy/jittery data
            missing_threshold: Maximum proportion of missing data to accept
            save_to_db: Whether to save results to database
            velocity_threshold: Velocity threshold for fixation detection (deg/s)
            missing_threshold: Maximum proportion of missing data to accept
            save_to_db: Whether to save results to database
        
        Returns:
            PreprocessGazeResponse with quality metrics, fixations, and saccades
        """
        # Convert schemas to preprocessing objects
        raw_points = [
            RawGazePoint(
                timestamp=p.timestamp,
                x=p.x,
                y=p.y,
                left_validity=p.left_validity,
                right_validity=p.right_validity,
                screen_x=p.screen_x,
                screen_y=p.screen_y
            )
            for p in gaze_points
        ]
        
        # Configure preprocessor
        self.preprocessor.velocity_threshold = velocity_threshold
        self.preprocessor.missing_threshold = missing_threshold
        
        # Run preprocessing
        result = self.preprocessor.process_trial(raw_points)
        
        # Convert results to schemas
        quality_metrics = schemas.QualityMetricsSchema(
            total_samples=result['quality_metrics'].total_samples,
            valid_samples=result['quality_metrics'].valid_samples,
            missing_percentage=result['quality_metrics'].missing_percentage,
            mean_calibration_error=result['quality_metrics'].mean_calibration_error,
            is_valid=result['quality_metrics'].is_valid,
            rejection_reason=result['quality_metrics'].rejection_reason,
            fixation_count=len(result['fixations']),
            saccade_count=len(result['saccades'])
        )
        
        fixations = [
            schemas.FixationSchema(
                start_time=f.start_time,
                end_time=f.end_time,
                duration=f.duration,
                x=f.x,
                y=f.y,
                screen_x=f.screen_x,
                screen_y=f.screen_y,
                point_count=f.point_count,
                dispersion=f.dispersion
            )
            for f in result['fixations']
        ]
        
        saccades = [
            schemas.SaccadeSchema(
                start_time=s.start_time,
                end_time=s.end_time,
                duration=s.duration,
                start_x=s.start_x,
                start_y=s.start_y,
                end_x=s.end_x,
                end_y=s.end_y,
                amplitude=s.amplitude,
                velocity=s.velocity
            )
            for s in result['saccades']
        ]
        
        # Save to database if requested
        if save_to_db:
            self._save_preprocessing_results(
                session_id=session_id,
                trial_id=trial_id,
                quality_metrics=result['quality_metrics'],
                fixations=result['fixations'],
                saccades=result['saccades']
            )
        
        message = None
        if not result['is_valid']:
            message = f"Trial rejected: {quality_metrics.rejection_reason}"
        else:
            message = f"Successfully preprocessed {quality_metrics.valid_samples} samples into {len(fixations)} fixations and {len(saccades)} saccades"
        
        return schemas.PreprocessGazeResponse(
            quality_metrics=quality_metrics,
            fixations=fixations,
            saccades=saccades,
            is_valid=result['is_valid'],
            message=message
        )
    
    def _save_preprocessing_results(
        self,
        session_id: str,
        trial_id: Optional[str],
        quality_metrics,
        fixations: List[PreprocessFixation],
        saccades: List[PreprocessSaccade]
    ):
        """Save preprocessing results to database."""
        # Get session DB ID
        session_db_id = self.get_session_db_id(session_id)
        if not session_db_id:
            raise ValueError(f"Session {session_id} not found")
        
        # Save quality metrics
        quality_record = models.TrialQualityMetrics(
            session_id=session_db_id,
            trial_id=trial_id,
            total_samples=convert_numpy_types(quality_metrics.total_samples),
            valid_samples=convert_numpy_types(quality_metrics.valid_samples),
            missing_percentage=convert_numpy_types(quality_metrics.missing_percentage),
            mean_calibration_error=convert_numpy_types(quality_metrics.mean_calibration_error),
            is_valid=bool(quality_metrics.is_valid),
            rejection_reason=convert_numpy_types(quality_metrics.rejection_reason),
            fixation_count=len(fixations),
            saccade_count=len(saccades)
        )
        self.db.add(quality_record)
        
        # Save fixations
        for fix in fixations:
            fixation_record = models.Fixation(
                session_id=session_db_id,
                start_time=convert_numpy_types(fix.start_time),
                end_time=convert_numpy_types(fix.end_time),
                duration=convert_numpy_types(fix.duration),
                x=convert_numpy_types(fix.x),
                y=convert_numpy_types(fix.y),
                screen_x=convert_numpy_types(fix.screen_x),
                screen_y=convert_numpy_types(fix.screen_y),
                point_count=convert_numpy_types(fix.point_count),
                dispersion=convert_numpy_types(fix.dispersion),
                span_id=getattr(fix, "span_id", None),
            )
            self.db.add(fixation_record)
        
        # Save saccades
        for sac in saccades:
            saccade_record = models.Saccade(
                session_id=session_db_id,
                start_time=convert_numpy_types(sac.start_time),
                end_time=convert_numpy_types(sac.end_time),
                duration=convert_numpy_types(sac.duration),
                start_x=convert_numpy_types(sac.start_x),
                start_y=convert_numpy_types(sac.start_y),
                end_x=convert_numpy_types(sac.end_x),
                end_y=convert_numpy_types(sac.end_y),
                amplitude=convert_numpy_types(sac.amplitude),
                velocity=convert_numpy_types(sac.velocity),
            )
            self.db.add(saccade_record)
        
        self.db.commit()
    
    def get_fixations_for_session(
        self,
        session_id: str,
        start_time: Optional[float] = None,
        end_time: Optional[float] = None
    ) -> List[schemas.FixationSchema]:
        """
        Retrieve fixations for a session, optionally filtered by time range.
        
        Args:
            session_id: Session UUID
            start_time: Optional start time (microseconds)
            end_time: Optional end time (microseconds)
        
        Returns:
            List of FixationSchema objects
        """
        session_db_id = self.get_session_db_id(session_id)
        if not session_db_id:
            return []
        
        query = self.db.query(models.Fixation).filter(
            models.Fixation.session_id == session_db_id
        )
        
        if start_time is not None:
            query = query.filter(models.Fixation.start_time >= start_time)
        if end_time is not None:
            query = query.filter(models.Fixation.end_time <= end_time)
        
        query = query.order_by(models.Fixation.start_time)
        
        fixations = query.all()
        
        return [
            schemas.FixationSchema(
                start_time=f.start_time,
                end_time=f.end_time,
                duration=f.duration,
                x=f.x,
                y=f.y,
                screen_x=f.screen_x,
                screen_y=f.screen_y,
                point_count=f.point_count,
                dispersion=f.dispersion,
                span_id=f.span_id
            )
            for f in fixations
        ]
    
    def get_quality_metrics_for_session(
        self,
        session_id: str
    ) -> List[schemas.QualityMetricsSchema]:
        """Get all quality metrics for a session."""
        session_db_id = self.get_session_db_id(session_id)
        if not session_db_id:
            return []
        
        metrics = self.db.query(models.TrialQualityMetrics).filter(
            models.TrialQualityMetrics.session_id == session_db_id
        ).order_by(models.TrialQualityMetrics.timestamp).all()
        
        return [
            schemas.QualityMetricsSchema(
                total_samples=m.total_samples,
                valid_samples=m.valid_samples,
                missing_percentage=m.missing_percentage,
                mean_calibration_error=m.mean_calibration_error,
                is_valid=m.is_valid,
                rejection_reason=m.rejection_reason,
                fixation_count=m.fixation_count,
                saccade_count=m.saccade_count
            )
            for m in metrics
        ]
    
    # ========== Option B: "Done Reading" Data Collection Methods ==========
    
    def process_trial_gaze_data(
        self,
        session_id: int,
        trial_id: str,
        reading_start_time_ms: float,
        reading_end_time_ms: float,
        gaze_points: List[schemas.RawGazePointSchema],
        velocity_threshold: float = 50.0,
        missing_threshold: float = 0.4
    ) -> schemas.DoneReadingResponse:
        """
        Process gaze data for a single trial's reading period.
        
        Called when user clicks "Done Reading" button.
        Preprocesses only the reading-period gaze data (excludes questionnaire period).
        
        Args:
            session_id: Database session ID
            trial_id: Trial identifier (e.g., "L1-Q1-hallucinated")
            reading_start_time_ms: Start of reading period (milliseconds)
            reading_end_time_ms: End of reading period (when "Done Reading" clicked)
            gaze_points: Raw gaze points from reading period
            velocity_threshold: I-VT threshold for fixation detection
            missing_threshold: Maximum acceptable missing data %
        
        Returns:
            DoneReadingResponse with trial-level gaze data
        """
        import logging as py_logging
        logger = py_logging.getLogger(__name__)
        
        logger.info(f"Processing {len(gaze_points)} gaze points for trial {trial_id}")
        if gaze_points:
            first_point = gaze_points[0]
            logger.info(f"First point: x={first_point.x}, y={first_point.y}, timestamp={first_point.timestamp}")
            last_point = gaze_points[-1]
            logger.info(f"Last point: x={last_point.x}, y={last_point.y}, timestamp={last_point.timestamp}")
        
        # Convert gaze points to preprocessing format
        raw_points = [
            RawGazePoint(
                timestamp=p.timestamp,
                x=p.x,
                y=p.y,
                left_validity=p.left_validity,
                right_validity=p.right_validity,
                screen_x=p.screen_x,
                screen_y=p.screen_y
            )
            for p in gaze_points
        ]
        
        # Configure and run preprocessor
        self.preprocessor.velocity_threshold = velocity_threshold
        self.preprocessor.missing_threshold = missing_threshold
        logger.info(f"Running preprocessor with velocity_threshold={velocity_threshold}, missing_threshold={missing_threshold}")
        result = self.preprocessor.process_trial(raw_points)
        logger.info(f"Preprocessing result: is_valid={result['quality_metrics'].is_valid}, reason={result['quality_metrics'].rejection_reason}")
        
        # Calculate trial-level statistics
        reading_duration_ms = reading_end_time_ms - reading_start_time_ms
        fixations = result['fixations']
        saccades = result['saccades']
        
        total_fixation_time_ms = sum(f.duration for f in fixations)
        mean_fixation_duration_ms = (
            total_fixation_time_ms / len(fixations) if fixations else 0.0
        )
        
        # Aggregate span metrics from fixations
        span_metrics = self._aggregate_span_metrics_from_fixations(fixations)
        span_metrics = convert_numpy_types(span_metrics)  # Convert numpy types
        
        # Create trial gaze data record
        trial_gaze_record = models.TrialGazeData(
            session_id=session_id,
            trial_id=trial_id,
            reading_start_time=convert_numpy_types(reading_start_time_ms * 1000),  # convert to microseconds
            reading_end_time=convert_numpy_types(reading_end_time_ms * 1000),
            reading_duration_ms=convert_numpy_types(reading_duration_ms),
            raw_gaze_count=len(gaze_points),
            fixation_count=len(fixations),
            saccade_count=len(saccades),
            total_samples=convert_numpy_types(result['quality_metrics'].total_samples),
            valid_samples=convert_numpy_types(result['quality_metrics'].valid_samples),
            missing_percentage=convert_numpy_types(result['quality_metrics'].missing_percentage),
            is_valid=result['quality_metrics'].is_valid,
            rejection_reason=result['quality_metrics'].rejection_reason,
            mean_fixation_duration_ms=convert_numpy_types(mean_fixation_duration_ms),
            total_fixation_time_ms=convert_numpy_types(total_fixation_time_ms),
            span_metrics=span_metrics
        )
        
        # Save to database
        self.db.add(trial_gaze_record)
        self.db.flush()  # Flush to get the ID without committing
        
        # Save quality metrics
        quality_record = models.TrialQualityMetrics(
            session_id=session_id,
            trial_id=trial_id,
            total_samples=result['quality_metrics'].total_samples,
            valid_samples=result['quality_metrics'].valid_samples,
            missing_percentage=result['quality_metrics'].missing_percentage,
            mean_calibration_error=result['quality_metrics'].mean_calibration_error,
            is_valid=result['quality_metrics'].is_valid,
            rejection_reason=result['quality_metrics'].rejection_reason,
            fixation_count=len(fixations),
            saccade_count=len(saccades)
        )
        self.db.add(quality_record)
        
        # Save detailed fixations/saccades for this trial
        self._save_trial_fixations_and_saccades(session_id, trial_id, fixations, saccades)
        
        self.db.commit()

        # Update (upsert) user-level aggregation so user_gaze_data is never empty.
        # This is also computed on-demand by /experiment/user_gaze_stats and exports,
        # but persisting it here makes the table reflect completed trials immediately.
        self.aggregate_user_gaze_data(session_id)
        
        # Create response schema
        trial_data_schema = schemas.TrialGazeDataSchema(
            id=trial_gaze_record.id,
            session_id=session_id,
            trial_id=trial_id,
            reading_duration_ms=reading_duration_ms,
            fixation_count=len(fixations),
            saccade_count=len(saccades),
            total_samples=result['quality_metrics'].total_samples,
            valid_samples=result['quality_metrics'].valid_samples,
            missing_percentage=result['quality_metrics'].missing_percentage,
            is_valid=result['quality_metrics'].is_valid,
            mean_fixation_duration_ms=mean_fixation_duration_ms,
            total_fixation_time_ms=total_fixation_time_ms,
            span_metrics=span_metrics
        )
        
        return schemas.DoneReadingResponse(
            trial_gaze_data=trial_data_schema,
            trial_quality_valid=result['quality_metrics'].is_valid,
            message=f"Trial {trial_id} processed: {len(fixations)} fixations, {len(saccades)} saccades"
        )
    
    def _aggregate_span_metrics_from_fixations(self, fixations: List[PreprocessFixation]) -> Dict:
        """
        Aggregate fixation data by span_id.
        
        For each span, tracks:
        - Total dwell time (sum of fixation durations)
        - Fixation count
        - Entry count (number of separate fixation clusters)
        """
        span_metrics = {}
        
        for fixation in fixations:
            span_id = fixation.span_id if hasattr(fixation, 'span_id') else None
            if not span_id:
                continue
            
            if span_id not in span_metrics:
                span_metrics[span_id] = {
                    'dwell_time_ms': 0.0,
                    'fixation_count': 0,
                    'entry_count': 0,
                    'mean_x': 0.0,
                    'mean_y': 0.0
                }
            
            span_metrics[span_id]['dwell_time_ms'] += fixation.duration
            span_metrics[span_id]['fixation_count'] += 1
            span_metrics[span_id]['mean_x'] = fixation.x
            span_metrics[span_id]['mean_y'] = fixation.y
        
        return span_metrics
    
    def _save_trial_fixations_and_saccades(
        self,
        session_id: int,
        trial_id: str,
        fixations: List[PreprocessFixation],
        saccades: List[PreprocessSaccade]
    ):
        """Save fixations and saccades with trial reference."""
        # Save fixations
        for fix in fixations:
            fixation_record = models.Fixation(
                session_id=session_id,
                start_time=convert_numpy_types(fix.start_time),
                end_time=convert_numpy_types(fix.end_time),
                duration=convert_numpy_types(fix.duration),
                x=convert_numpy_types(fix.x),
                y=convert_numpy_types(fix.y),
                screen_x=convert_numpy_types(fix.screen_x),
                screen_y=convert_numpy_types(fix.screen_y),
                point_count=convert_numpy_types(fix.point_count),
                dispersion=convert_numpy_types(fix.dispersion),
                span_id=getattr(fix, 'span_id', None)
            )
            self.db.add(fixation_record)
        
        # Save saccades
        for sac in saccades:
            saccade_record = models.Saccade(
                session_id=session_id,
                start_time=convert_numpy_types(sac.start_time),
                end_time=convert_numpy_types(sac.end_time),
                duration=convert_numpy_types(sac.duration),
                start_x=convert_numpy_types(sac.start_x),
                start_y=convert_numpy_types(sac.start_y),
                end_x=convert_numpy_types(sac.end_x),
                end_y=convert_numpy_types(sac.end_y),
                amplitude=convert_numpy_types(sac.amplitude),
                velocity=convert_numpy_types(sac.velocity)
            )
            self.db.add(saccade_record)
    
    def aggregate_user_gaze_data(self, session_id: int) -> schemas.UserGazeDataSchema:
        """
        Aggregate gaze data across all trials in a session (user level).
        
        Called after each trial or when exporting user-level data.
        Computes aggregate statistics from all completed trials.
        
        Args:
            session_id: Database session ID
        
        Returns:
            UserGazeDataSchema with aggregated metrics
        """
        # Aggregate metrics are derived from trial_gaze_data (valid trials only)
        # and then materialized into user_gaze_data for convenient querying.
        total_trials = self.db.query(models.TrialGazeData).filter(
            models.TrialGazeData.session_id == session_id
        ).count()

        trial_data = self.db.query(models.TrialGazeData).filter(
            models.TrialGazeData.session_id == session_id,
            models.TrialGazeData.is_valid.is_(True)
        ).all()

        valid_trials = len(trial_data)

        # Create or update user gaze data record (always upsert a row)
        user_gaze = self.db.query(models.UserGazeData).filter(
            models.UserGazeData.session_id == session_id
        ).first()

        if not user_gaze:
            user_gaze = models.UserGazeData(session_id=session_id)
            self.db.add(user_gaze)

        if not trial_data:
            # Persist an explicit "empty" aggregate so the table isn't empty
            # even if preprocessing hasn't produced valid trials yet.
            user_gaze.total_trials_completed = total_trials
            user_gaze.valid_trials = 0
            user_gaze.total_reading_time_ms = 0.0
            user_gaze.total_fixation_count = 0
            user_gaze.total_saccade_count = 0
            user_gaze.mean_fixation_duration_ms = None
            user_gaze.overall_fixation_time_ms = 0.0
            user_gaze.overall_missing_percentage = 0.0
            user_gaze.average_missing_percentage = None
            user_gaze.aggregated_span_metrics = None
            user_gaze.mean_saccade_velocity = None
            user_gaze.mean_fixation_amplitude = None

            self.db.commit()

            return schemas.UserGazeDataSchema(
                session_id=session_id,
                total_trials_completed=total_trials,
                valid_trials=0,
                total_reading_time_ms=0.0,
                total_fixation_count=0,
                total_saccade_count=0,
                overall_fixation_time_ms=0.0,
                overall_missing_percentage=0.0,
            )
        
        total_reading_time = sum(t.reading_duration_ms for t in trial_data)
        total_fixations = sum(t.fixation_count for t in trial_data)
        total_saccades = sum(t.saccade_count for t in trial_data)
        total_fixation_time = sum(t.total_fixation_time_ms or 0 for t in trial_data)
        
        mean_fixation_duration = (
            total_fixation_time / total_fixations if total_fixations > 0 else 0.0
        )
        
        # Average missing percentage across valid trials
        avg_missing = (
            sum(t.missing_percentage for t in trial_data) / valid_trials 
            if valid_trials > 0 else 0.0
        )
        
        # Aggregate span metrics across all trials
        aggregated_spans = self._aggregate_spans_across_trials(trial_data)
        
        # Get saccade statistics for velocity/amplitude
        mean_velocity, mean_amplitude = self._compute_saccade_stats(session_id)
        
        # Update aggregated values
        user_gaze.total_trials_completed = total_trials
        user_gaze.valid_trials = valid_trials
        user_gaze.total_reading_time_ms = total_reading_time
        user_gaze.total_fixation_count = total_fixations
        user_gaze.total_saccade_count = total_saccades
        user_gaze.mean_fixation_duration_ms = mean_fixation_duration
        user_gaze.overall_fixation_time_ms = total_fixation_time
        user_gaze.overall_missing_percentage = avg_missing
        user_gaze.aggregated_span_metrics = aggregated_spans
        user_gaze.mean_saccade_velocity = mean_velocity
        user_gaze.mean_fixation_amplitude = mean_amplitude
        
        self.db.commit()
        
        return schemas.UserGazeDataSchema(
            session_id=session_id,
            total_trials_completed=total_trials,
            valid_trials=valid_trials,
            total_reading_time_ms=total_reading_time,
            total_fixation_count=total_fixations,
            total_saccade_count=total_saccades,
            mean_fixation_duration_ms=mean_fixation_duration,
            overall_fixation_time_ms=total_fixation_time,
            overall_missing_percentage=avg_missing,
            aggregated_span_metrics=aggregated_spans
        )
    
    def _aggregate_spans_across_trials(self, trial_data: List[models.TrialGazeData]) -> Dict:
        """Aggregate span metrics from all trials."""
        aggregated = {}
        
        for trial in trial_data:
            if not trial.span_metrics:
                continue
            
            for span_id, metrics in trial.span_metrics.items():
                if span_id not in aggregated:
                    aggregated[span_id] = {
                        'total_dwell_time_ms': 0.0,
                        'total_fixations': 0,
                        'trial_count': 0
                    }
                
                aggregated[span_id]['total_dwell_time_ms'] += metrics.get('dwell_time_ms', 0.0)
                aggregated[span_id]['total_fixations'] += metrics.get('fixation_count', 0)
                aggregated[span_id]['trial_count'] += 1
        
        return aggregated
    
    def _compute_saccade_stats(self, session_id: int) -> tuple:
        """Compute mean saccade velocity and amplitude for session."""
        saccades = self.db.query(models.Saccade).filter(
            models.Saccade.session_id == session_id
        ).all()
        
        if not saccades:
            return None, None
        
        mean_velocity = sum(s.velocity for s in saccades) / len(saccades) if saccades else None
        mean_amplitude = sum(s.amplitude for s in saccades) / len(saccades) if saccades else None
        
        return mean_velocity, mean_amplitude
    
    def get_user_gaze_export(self, session_id: int) -> schemas.UserGazeExportSchema:
        """
        Export complete user-level gaze data including trial summaries.
        
        Args:
            session_id: Database session ID
        
        Returns:
            UserGazeExportSchema with aggregated data and trial summaries
        """
        # Get aggregated user data (triggers update if needed)
        user_data = self.aggregate_user_gaze_data(session_id)
        
        # Get all trial data summaries
        trials = self.db.query(models.TrialGazeData).filter(
            models.TrialGazeData.session_id == session_id
        ).order_by(models.TrialGazeData.created_at).all()
        
        trial_summaries = [
            schemas.TrialGazeDataSchema(
                id=t.id,
                session_id=t.session_id,
                trial_id=t.trial_id,
                reading_duration_ms=t.reading_duration_ms,
                fixation_count=t.fixation_count,
                saccade_count=t.saccade_count,
                total_samples=t.total_samples,
                valid_samples=t.valid_samples,
                missing_percentage=t.missing_percentage,
                is_valid=t.is_valid,
                mean_fixation_duration_ms=t.mean_fixation_duration_ms,
                total_fixation_time_ms=t.total_fixation_time_ms,
                span_metrics=t.span_metrics
            )
            for t in trials
        ]
        
        return schemas.UserGazeExportSchema(
            user_gaze_data=user_data,
            trial_data_summary=trial_summaries
        )
