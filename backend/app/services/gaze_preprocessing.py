"""
Gaze Data Preprocessing Module

This module implements comprehensive preprocessing for eye-tracking data:
1. Remove blinks & lost tracking samples
2. Convert raw gaze to fixations & saccades using Salvucci-Goldberg algorithm
3. Quality checks: exclude trials with >40% missing data or poor calibration

References:
- Salvucci, D. D., & Goldberg, J. H. (2000). Identifying fixations and saccades 
  in eye-tracking protocols. ETRA 2000.
"""

import numpy as np
from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass
from datetime import datetime


@dataclass
class RawGazePoint:
    """Raw gaze data point from eye tracker."""
    timestamp: float  # microseconds
    x: float  # normalized 0-1
    y: float  # normalized 0-1
    left_validity: bool
    right_validity: bool
    screen_x: Optional[float] = None
    screen_y: Optional[float] = None


@dataclass
class Fixation:
    """Detected fixation event."""
    start_time: float  # microseconds
    end_time: float  # microseconds
    duration: float  # milliseconds
    x: float  # mean x position (normalized)
    y: float  # mean y position (normalized)
    screen_x: Optional[float] = None  # mean screen x
    screen_y: Optional[float] = None  # mean screen y
    point_count: int = 0  # number of gaze points in fixation
    dispersion: float = 0.0  # spatial dispersion


@dataclass
class Saccade:
    """Detected saccade event."""
    start_time: float  # microseconds
    end_time: float  # microseconds
    duration: float  # milliseconds
    start_x: float
    start_y: float
    end_x: float
    end_y: float
    amplitude: float  # Euclidean distance
    velocity: float  # degrees/second or pixels/second


@dataclass
class QualityMetrics:
    """Quality metrics for a trial/session."""
    total_samples: int
    valid_samples: int
    missing_percentage: float
    mean_calibration_error: Optional[float] = None
    is_valid: bool = True
    rejection_reason: Optional[str] = None


class GazePreprocessor:
    """
    Preprocesses raw gaze data into fixations and saccades.
    
    Uses the Salvucci-Goldberg velocity-threshold identification (I-VT) algorithm
    with optional smoothing to handle noisy eye-tracking data.
    """
    
    def __init__(
        self,
        velocity_threshold: float = 100.0,  # degrees/second (increased for noisy data)
        fixation_min_duration: float = 60.0,  # milliseconds
        saccade_min_duration: float = 10.0,  # milliseconds
        missing_threshold: float = 0.4,  # 40% missing data threshold
        screen_width: float = 1920.0,  # pixels
        screen_height: float = 1080.0,  # pixels
        screen_distance: float = 600.0,  # mm
        screen_width_mm: float = 530.0,  # mm
        smoothing_window: int = 3,  # number of samples for moving average smoothing
    ):
        """
        Initialize preprocessor with algorithm parameters.
        
        Args:
            velocity_threshold: Threshold to distinguish fixations from saccades (deg/s)
                               Higher values = more tolerant of jitter (recommended: 50-150 for noisy data)
            fixation_min_duration: Minimum duration for valid fixation (ms)
            saccade_min_duration: Minimum duration for valid saccade (ms)
            missing_threshold: Maximum proportion of missing data to accept trial
            screen_width: Screen width in pixels
            screen_height: Screen height in pixels
            screen_distance: Viewing distance in mm
            screen_width_mm: Physical screen width in mm
            smoothing_window: Window size for moving average smoothing (odd number recommended)
        """
        self.velocity_threshold = velocity_threshold
        self.fixation_min_duration = fixation_min_duration
        self.saccade_min_duration = saccade_min_duration
        self.missing_threshold = missing_threshold
        self.smoothing_window = smoothing_window
        
        # Screen parameters for visual angle calculation
        self.screen_width = screen_width
        self.screen_height = screen_height
        self.screen_distance = screen_distance
        self.screen_width_mm = screen_width_mm
        self.screen_height_mm = screen_width_mm * (screen_height / screen_width)
        
        # Calculate pixels per degree
        self.pixels_per_degree = self._calculate_pixels_per_degree()
    
    def _calculate_pixels_per_degree(self) -> float:
        """Calculate pixels per degree of visual angle."""
        # Visual angle of screen width in degrees
        screen_width_deg = 2 * np.arctan(
            self.screen_width_mm / (2 * self.screen_distance)
        ) * (180 / np.pi)
        
        return self.screen_width / screen_width_deg
    
    def _pixel_distance_to_degrees(self, pixel_dist: float) -> float:
        """Convert pixel distance to degrees of visual angle."""
        return pixel_dist / self.pixels_per_degree
    
    def remove_invalid_samples(
        self, 
        gaze_points: List[RawGazePoint]
    ) -> Tuple[List[RawGazePoint], QualityMetrics]:
        """
        Step 1: Remove blinks and lost tracking samples.
        
        A sample is considered invalid if:
        - Both eyes have invalid tracking
        - Coordinates are outside valid range (0-1 for normalized)
        
        Returns:
            Tuple of (valid_points, quality_metrics)
        """
        valid_points = []
        total_samples = len(gaze_points)
        
        for point in gaze_points:
            # Check if at least one eye has valid tracking
            has_valid_eye = point.left_validity or point.right_validity
            
            # Check if coordinates are in valid range
            coords_valid = (
                0.0 <= point.x <= 1.0 and 
                0.0 <= point.y <= 1.0
            )
            
            if has_valid_eye and coords_valid:
                valid_points.append(point)
        
        # Calculate quality metrics
        valid_samples = len(valid_points)
        missing_percentage = 1.0 - (valid_samples / total_samples) if total_samples > 0 else 1.0
        
        is_valid = missing_percentage <= self.missing_threshold
        rejection_reason = None
        if not is_valid:
            rejection_reason = f"Excessive missing data: {missing_percentage*100:.1f}%"
        
        quality_metrics = QualityMetrics(
            total_samples=total_samples,
            valid_samples=valid_samples,
            missing_percentage=missing_percentage,
            is_valid=is_valid,
            rejection_reason=rejection_reason
        )
        
        return valid_points, quality_metrics
    
    def _smooth_gaze_data(
        self, 
        gaze_points: List[RawGazePoint]
    ) -> List[RawGazePoint]:
        """
        Apply moving average smoothing to reduce jitter/noise.
        
        This helps handle the "shivering cursor" problem by smoothing
        out high-frequency noise while preserving actual eye movements.
        
        Args:
            gaze_points: Raw gaze points
            
        Returns:
            Smoothed gaze points
        """
        if len(gaze_points) < self.smoothing_window or self.smoothing_window <= 1:
            return gaze_points
        
        smoothed_points = []
        half_window = self.smoothing_window // 2
        
        for i in range(len(gaze_points)):
            # Determine window bounds
            start_idx = max(0, i - half_window)
            end_idx = min(len(gaze_points), i + half_window + 1)
            
            window_points = gaze_points[start_idx:end_idx]
            
            # Calculate mean position in window
            mean_x = np.mean([p.x for p in window_points])
            mean_y = np.mean([p.y for p in window_points])
            
            # Calculate mean screen position if available
            screen_points = [p for p in window_points if p.screen_x is not None]
            if screen_points:
                mean_screen_x = np.mean([p.screen_x for p in screen_points])
                mean_screen_y = np.mean([p.screen_y for p in screen_points])
            else:
                mean_screen_x = None
                mean_screen_y = None
            
            # Create smoothed point (keep original timestamp and validity)
            smoothed_point = RawGazePoint(
                timestamp=gaze_points[i].timestamp,
                x=mean_x,
                y=mean_y,
                left_validity=gaze_points[i].left_validity,
                right_validity=gaze_points[i].right_validity,
                screen_x=mean_screen_x,
                screen_y=mean_screen_y
            )
            smoothed_points.append(smoothed_point)
        
        return smoothed_points
    
    def _calculate_velocity(
        self, 
        p1: RawGazePoint, 
        p2: RawGazePoint
    ) -> float:
        """
        Calculate point-to-point velocity in degrees/second.
        
        Uses screen coordinates if available, otherwise normalized coordinates.
        """
        # Time difference in seconds
        dt = (p2.timestamp - p1.timestamp) / 1_000_000.0
        
        if dt == 0:
            return 0.0
        
        # Use screen coordinates if available
        if p1.screen_x is not None and p2.screen_x is not None:
            dx = p2.screen_x - p1.screen_x
            dy = p2.screen_y - p1.screen_y
        else:
            # Convert normalized to screen coordinates
            dx = (p2.x - p1.x) * self.screen_width
            dy = (p2.y - p1.y) * self.screen_height
        
        # Euclidean distance in pixels
        pixel_distance = np.sqrt(dx**2 + dy**2)
        
        # Convert to degrees
        degree_distance = self._pixel_distance_to_degrees(pixel_distance)
        
        # Velocity in degrees/second
        velocity = degree_distance / dt
        
        return velocity
    
    def detect_fixations_saccades(
        self, 
        gaze_points: List[RawGazePoint],
        apply_smoothing: bool = True
    ) -> Tuple[List[Fixation], List[Saccade]]:
        """
        Step 2: Implement Salvucci-Goldberg velocity-threshold (I-VT) algorithm.
        
        The algorithm:
        0. Apply smoothing to reduce jitter (if enabled)
        1. Calculate point-to-point velocities
        2. Classify points as fixation (velocity < threshold) or saccade
        3. Merge consecutive fixation points into fixation events
        4. Merge consecutive saccade points into saccade events
        5. Apply duration filters
        
        Args:
            gaze_points: List of raw gaze points
            apply_smoothing: Whether to apply moving average smoothing (recommended for noisy data)
        
        Returns:
            Tuple of (fixations, saccades)
        """
        if len(gaze_points) < 2:
            return [], []
        
        # Step 0: Apply smoothing to reduce jitter
        if apply_smoothing:
            gaze_points = self._smooth_gaze_data(gaze_points)
        
        # Step 1: Calculate velocities
        velocities = []
        for i in range(len(gaze_points) - 1):
            vel = self._calculate_velocity(gaze_points[i], gaze_points[i + 1])
            velocities.append(vel)
        
        # Last point gets velocity of 0
        velocities.append(0.0)
        
        # Step 2: Classify points
        classifications = []
        for vel in velocities:
            if vel < self.velocity_threshold:
                classifications.append('fixation')
            else:
                classifications.append('saccade')
        
        # Step 3 & 4: Merge consecutive points into events
        fixations = []
        saccades = []
        
        i = 0
        while i < len(gaze_points):
            current_type = classifications[i]
            start_idx = i
            
            # Find end of current event
            while i < len(gaze_points) and classifications[i] == current_type:
                i += 1
            
            end_idx = i - 1
            event_points = gaze_points[start_idx:end_idx + 1]
            
            if current_type == 'fixation':
                fixation = self._create_fixation(event_points)
                if fixation.duration >= self.fixation_min_duration:
                    fixations.append(fixation)
            else:  # saccade
                if len(event_points) >= 2:
                    saccade = self._create_saccade(event_points)
                    if saccade.duration >= self.saccade_min_duration:
                        saccades.append(saccade)
        
        return fixations, saccades
    
    def _create_fixation(self, points: List[RawGazePoint]) -> Fixation:
        """Create a fixation from a group of gaze points."""
        start_time = points[0].timestamp
        end_time = points[-1].timestamp
        duration = (end_time - start_time) / 1000.0  # Convert to ms
        
        # Calculate mean position
        x_coords = [p.x for p in points]
        y_coords = [p.y for p in points]
        mean_x = np.mean(x_coords)
        mean_y = np.mean(y_coords)
        
        # Calculate screen coordinates if available
        screen_x = None
        screen_y = None
        if points[0].screen_x is not None:
            screen_x = np.mean([p.screen_x for p in points])
            screen_y = np.mean([p.screen_y for p in points])
        
        # Calculate dispersion (RMS deviation from mean)
        dispersion = np.sqrt(
            np.mean([(x - mean_x)**2 + (y - mean_y)**2 for x, y in zip(x_coords, y_coords)])
        )
        
        return Fixation(
            start_time=start_time,
            end_time=end_time,
            duration=duration,
            x=mean_x,
            y=mean_y,
            screen_x=screen_x,
            screen_y=screen_y,
            point_count=len(points),
            dispersion=dispersion
        )
    
    def _create_saccade(self, points: List[RawGazePoint]) -> Saccade:
        """Create a saccade from a group of gaze points."""
        start_point = points[0]
        end_point = points[-1]
        
        start_time = start_point.timestamp
        end_time = end_point.timestamp
        duration = (end_time - start_time) / 1000.0  # Convert to ms
        
        # Calculate amplitude
        if start_point.screen_x is not None:
            dx = end_point.screen_x - start_point.screen_x
            dy = end_point.screen_y - start_point.screen_y
            amplitude_pixels = np.sqrt(dx**2 + dy**2)
            amplitude = self._pixel_distance_to_degrees(amplitude_pixels)
        else:
            dx = (end_point.x - start_point.x) * self.screen_width
            dy = (end_point.y - start_point.y) * self.screen_height
            amplitude_pixels = np.sqrt(dx**2 + dy**2)
            amplitude = self._pixel_distance_to_degrees(amplitude_pixels)
        
        # Calculate velocity
        velocity = amplitude / (duration / 1000.0) if duration > 0 else 0.0
        
        return Saccade(
            start_time=start_time,
            end_time=end_time,
            duration=duration,
            start_x=start_point.x,
            start_y=start_point.y,
            end_x=end_point.x,
            end_y=end_point.y,
            amplitude=amplitude,
            velocity=velocity
        )
    
    def check_calibration_quality(
        self,
        fixations: List[Fixation],
        expected_positions: Optional[List[Tuple[float, float]]] = None
    ) -> Tuple[bool, Optional[float]]:
        """
        Step 3 (optional): Check calibration quality.
        
        If expected_positions are provided (from calibration routine),
        compare against actual fixation positions.
        
        Returns:
            Tuple of (is_valid, mean_error_degrees)
        """
        if expected_positions is None or len(fixations) == 0:
            return True, None
        
        # Match fixations to expected positions (simplified - assumes temporal order)
        errors = []
        for i, (exp_x, exp_y) in enumerate(expected_positions):
            if i >= len(fixations):
                break
            
            fix = fixations[i]
            
            # Calculate error in pixels
            dx = (fix.x - exp_x) * self.screen_width
            dy = (fix.y - exp_y) * self.screen_height
            error_pixels = np.sqrt(dx**2 + dy**2)
            
            # Convert to degrees
            error_degrees = self._pixel_distance_to_degrees(error_pixels)
            errors.append(error_degrees)
        
        if len(errors) == 0:
            return True, None
        
        mean_error = np.mean(errors)
        
        # Typical threshold: 1-2 degrees is acceptable
        # >2 degrees suggests poor calibration
        is_valid = mean_error < 2.0
        
        return is_valid, mean_error
    
    def process_trial(
        self,
        gaze_points: List[RawGazePoint],
        expected_calibration_positions: Optional[List[Tuple[float, float]]] = None
    ) -> Dict:
        """
        Complete preprocessing pipeline for a trial.
        
        Returns:
            Dictionary with:
            - quality_metrics: QualityMetrics object
            - fixations: List of Fixation objects
            - saccades: List of Saccade objects
            - is_valid: bool indicating if trial passes quality checks
        """
        # Step 1: Remove invalid samples
        valid_points, quality_metrics = self.remove_invalid_samples(gaze_points)
        
        if not quality_metrics.is_valid:
            return {
                'quality_metrics': quality_metrics,
                'fixations': [],
                'saccades': [],
                'is_valid': False
            }
        
        # Step 2: Detect fixations and saccades
        fixations, saccades = self.detect_fixations_saccades(valid_points)
        
        # Step 3: Check calibration quality (if calibration data provided)
        calibration_valid = True
        calibration_error = None
        
        if expected_calibration_positions is not None:
            calibration_valid, calibration_error = self.check_calibration_quality(
                fixations, 
                expected_calibration_positions
            )
            quality_metrics.mean_calibration_error = calibration_error
            
            if not calibration_valid:
                quality_metrics.is_valid = False
                quality_metrics.rejection_reason = (
                    f"Poor calibration: {calibration_error:.2f}° mean error"
                )
        
        return {
            'quality_metrics': quality_metrics,
            'fixations': fixations,
            'saccades': saccades,
            'is_valid': quality_metrics.is_valid
        }


# Convenience function for common use case
def preprocess_gaze_data(
    gaze_points: List[RawGazePoint],
    velocity_threshold: float = 100.0,  # Higher threshold for noisy data
    missing_threshold: float = 0.4,
    smoothing_window: int = 5  # Smooth over 5 samples to reduce jitter
) -> Dict:
    """
    Preprocess gaze data with default parameters optimized for noisy/jittery data.
    
    Args:
        gaze_points: List of raw gaze points
        velocity_threshold: Velocity threshold for I-VT algorithm (deg/s)
                           Default 100 deg/s handles jittery cursors well
        missing_threshold: Maximum proportion of missing data to accept
        smoothing_window: Window size for moving average smoothing (reduces jitter)
    
    Returns:
        Dictionary with preprocessing results
    """
    preprocessor = GazePreprocessor(
        velocity_threshold=velocity_threshold,
        missing_threshold=missing_threshold,
        smoothing_window=smoothing_window
    )
    
    return preprocessor.process_trial(gaze_points)
