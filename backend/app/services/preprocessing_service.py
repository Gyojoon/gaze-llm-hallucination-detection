"""
Service layer for gaze data preprocessing.

Handles conversion between database models and preprocessing algorithms.
"""

from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from datetime import datetime

from app.services.gaze_preprocessing import (
    GazePreprocessor, 
    RawGazePoint,
    Fixation as PreprocessFixation,
    Saccade as PreprocessSaccade,
)
from app.database import models
from app.models import schemas


class PreprocessingService:
    """Service for preprocessing gaze data and storing results."""
    
    def __init__(self, db: Session):
        self.db = db
        # Initialize with better defaults for noisy/jittery data
        self.preprocessor = GazePreprocessor(
            velocity_threshold=100.0,  # Higher threshold handles jitter better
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
        velocity_threshold: float = 100.0,  # Increased default for noisy data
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
            total_samples=quality_metrics.total_samples,
            valid_samples=quality_metrics.valid_samples,
            missing_percentage=quality_metrics.missing_percentage,
            mean_calibration_error=quality_metrics.mean_calibration_error,
            is_valid=quality_metrics.is_valid,
            rejection_reason=quality_metrics.rejection_reason,
            fixation_count=len(fixations),
            saccade_count=len(saccades)
        )
        self.db.add(quality_record)
        
        # Save fixations
        for fix in fixations:
            fixation_record = models.Fixation(
                session_id=session_db_id,
                start_time=fix.start_time,
                end_time=fix.end_time,
                duration=fix.duration,
                x=fix.x,
                y=fix.y,
                screen_x=fix.screen_x,
                screen_y=fix.screen_y,
                point_count=fix.point_count,
                dispersion=fix.dispersion
            )
            self.db.add(fixation_record)
        
        # Save saccades
        for sac in saccades:
            saccade_record = models.Saccade(
                session_id=session_db_id,
                start_time=sac.start_time,
                end_time=sac.end_time,
                duration=sac.duration,
                start_x=sac.start_x,
                start_y=sac.start_y,
                end_x=sac.end_x,
                end_y=sac.end_y,
                amplitude=sac.amplitude,
                velocity=sac.velocity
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
