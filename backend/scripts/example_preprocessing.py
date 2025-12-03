"""
Example script demonstrating gaze data preprocessing.

This script shows how to:
1. Load raw gaze data
2. Preprocess it (remove blinks, detect fixations/saccades)
3. Apply quality checks
4. Visualize results

Usage:
    python scripts/example_preprocessing.py
"""

import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.gaze_preprocessing import (
    GazePreprocessor,
    RawGazePoint,
    preprocess_gaze_data
)
import random
import time


def generate_sample_data(
    n_samples: int = 1000,
    fixation_duration: int = 300,  # ms
    sampling_rate: int = 90,  # Hz
    add_blinks: bool = True
) -> list:
    """
    Generate synthetic gaze data for testing.
    
    Simulates:
    - A fixation at center
    - A saccade to another location
    - Another fixation
    - Occasional blinks (invalid samples)
    """
    gaze_points = []
    current_time = time.time() * 1_000_000  # microseconds
    dt = 1_000_000 / sampling_rate  # time between samples in microseconds
    
    # Fixation 1: Center of screen
    n_fix1 = int(fixation_duration * sampling_rate / 1000)
    for i in range(n_fix1):
        # Add small random noise to simulate natural fixation dispersion
        x = 0.5 + random.gauss(0, 0.005)
        y = 0.5 + random.gauss(0, 0.005)
        
        # Occasionally add blinks
        valid = True
        if add_blinks and random.random() < 0.02:  # 2% blink rate
            valid = False
            x, y = 0.0, 0.0  # Invalid coordinates during blink
        
        gaze_points.append(RawGazePoint(
            timestamp=current_time,
            x=x,
            y=y,
            left_validity=valid,
            right_validity=valid,
            screen_x=x * 1920 if valid else None,
            screen_y=y * 1080 if valid else None
        ))
        current_time += dt
    
    # Saccade: Move to top-left
    n_saccade = 5
    for i in range(n_saccade):
        progress = i / n_saccade
        x = 0.5 - 0.3 * progress
        y = 0.5 - 0.3 * progress
        
        gaze_points.append(RawGazePoint(
            timestamp=current_time,
            x=x,
            y=y,
            left_validity=True,
            right_validity=True,
            screen_x=x * 1920,
            screen_y=y * 1080
        ))
        current_time += dt
    
    # Fixation 2: Top-left
    n_fix2 = int(fixation_duration * sampling_rate / 1000)
    for i in range(n_fix2):
        x = 0.2 + random.gauss(0, 0.005)
        y = 0.2 + random.gauss(0, 0.005)
        
        valid = True
        if add_blinks and random.random() < 0.02:
            valid = False
            x, y = 0.0, 0.0
        
        gaze_points.append(RawGazePoint(
            timestamp=current_time,
            x=x,
            y=y,
            left_validity=valid,
            right_validity=valid,
            screen_x=x * 1920 if valid else None,
            screen_y=y * 1080 if valid else None
        ))
        current_time += dt
    
    return gaze_points


def main():
    """Main example function."""
    print("=" * 70)
    print("Gaze Data Preprocessing Example")
    print("=" * 70)
    print()
    
    # Generate sample data
    print("1. Generating synthetic gaze data...")
    gaze_points = generate_sample_data(
        n_samples=1000,
        fixation_duration=300,  # ms
        add_blinks=True
    )
    print(f"   Generated {len(gaze_points)} raw gaze samples")
    print()
    
    # Preprocess using simple function
    print("2. Preprocessing with default parameters...")
    result = preprocess_gaze_data(
        gaze_points=gaze_points,
        velocity_threshold=30.0,  # deg/s
        missing_threshold=0.4  # 40%
    )
    
    # Display quality metrics
    print("\n3. Quality Metrics:")
    print("-" * 70)
    metrics = result['quality_metrics']
    print(f"   Total samples:        {metrics.total_samples}")
    print(f"   Valid samples:        {metrics.valid_samples}")
    print(f"   Missing percentage:   {metrics.missing_percentage * 100:.2f}%")
    print(f"   Trial valid:          {metrics.is_valid}")
    if metrics.rejection_reason:
        print(f"   Rejection reason:     {metrics.rejection_reason}")
    print()
    
    # Display fixation results
    print("4. Detected Fixations:")
    print("-" * 70)
    fixations = result['fixations']
    print(f"   Found {len(fixations)} fixations\n")
    
    for i, fix in enumerate(fixations, 1):
        print(f"   Fixation {i}:")
        print(f"     Duration:     {fix.duration:.1f} ms")
        print(f"     Position:     ({fix.x:.3f}, {fix.y:.3f})")
        print(f"     Screen pos:   ({fix.screen_x:.1f}, {fix.screen_y:.1f}) px")
        print(f"     Points:       {fix.point_count}")
        print(f"     Dispersion:   {fix.dispersion:.4f}")
        print()
    
    # Display saccade results
    print("5. Detected Saccades:")
    print("-" * 70)
    saccades = result['saccades']
    print(f"   Found {len(saccades)} saccades\n")
    
    for i, sac in enumerate(saccades, 1):
        print(f"   Saccade {i}:")
        print(f"     Duration:     {sac.duration:.1f} ms")
        print(f"     From:         ({sac.start_x:.3f}, {sac.start_y:.3f})")
        print(f"     To:           ({sac.end_x:.3f}, {sac.end_y:.3f})")
        print(f"     Amplitude:    {sac.amplitude:.2f} degrees")
        print(f"     Velocity:     {sac.velocity:.2f} deg/s")
        print()
    
    # Advanced example: Custom preprocessing parameters
    print("6. Advanced Example - Custom Parameters:")
    print("-" * 70)
    
    # Create preprocessor with custom parameters
    custom_preprocessor = GazePreprocessor(
        velocity_threshold=20.0,  # Lower threshold = more sensitive
        fixation_min_duration=80.0,  # Shorter minimum fixation
        saccade_min_duration=5.0,
        missing_threshold=0.3,  # More strict (30%)
        screen_width=1920.0,
        screen_height=1080.0
    )
    
    print(f"   Custom parameters:")
    print(f"     Velocity threshold:      {custom_preprocessor.velocity_threshold} deg/s")
    print(f"     Fixation min duration:   {custom_preprocessor.fixation_min_duration} ms")
    print(f"     Missing threshold:       {custom_preprocessor.missing_threshold * 100}%")
    print()
    
    custom_result = custom_preprocessor.process_trial(gaze_points)
    
    print(f"   Results:")
    print(f"     Fixations detected:      {len(custom_result['fixations'])}")
    print(f"     Saccades detected:       {len(custom_result['saccades'])}")
    print(f"     Trial valid:             {custom_result['is_valid']}")
    print()
    
    # Example with poor quality data
    print("7. Quality Check Example - Poor Data:")
    print("-" * 70)
    
    # Generate data with 50% missing samples
    poor_data = []
    for point in gaze_points[:100]:
        if random.random() < 0.5:
            # Create invalid sample
            poor_data.append(RawGazePoint(
                timestamp=point.timestamp,
                x=0.0,
                y=0.0,
                left_validity=False,
                right_validity=False
            ))
        else:
            poor_data.append(point)
    
    poor_result = preprocess_gaze_data(
        gaze_points=poor_data,
        missing_threshold=0.4
    )
    
    print(f"   Missing percentage:      {poor_result['quality_metrics'].missing_percentage * 100:.1f}%")
    print(f"   Trial valid:             {poor_result['is_valid']}")
    print(f"   Rejection reason:        {poor_result['quality_metrics'].rejection_reason}")
    print()
    
    print("=" * 70)
    print("Example complete!")
    print("=" * 70)
    print()
    print("Next steps:")
    print("  - Use the preprocessing API endpoint: POST /api/preprocessing/gaze")
    print("  - Integrate with your gaze data collection pipeline")
    print("  - Adjust parameters based on your specific use case")
    print()


if __name__ == "__main__":
    main()
