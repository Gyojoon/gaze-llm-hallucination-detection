#!/usr/bin/env python3
"""
Script to test gaze preprocessing with database integration.

This script:
1. Creates a test session
2. Generates synthetic gaze data
3. Saves raw gaze events to database
4. Runs preprocessing
5. Displays results (fixations, saccades, quality metrics)

Usage:
    python scripts/test_preprocessing_with_db.py
"""
import sys
from pathlib import Path

# Add backend directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database.database import database
from app.database.service import db_service
from app.services.preprocessing_service import PreprocessingService
from app.models.schemas import RawGazePointSchema
import random
import time
from datetime import datetime


def generate_synthetic_gaze_data(n_samples=500):
    """Generate realistic synthetic gaze data."""
    gaze_points = []
    current_time = time.time() * 1_000_000  # microseconds
    dt = 1_000_000 / 90  # 90Hz sampling rate
    
    print(f"Generating {n_samples} synthetic gaze samples...")
    
    # Simulate reading pattern: fixation -> saccade -> fixation
    for i in range(n_samples):
        # Create fixation patterns at different locations
        if i < 150:  # First fixation (center-left)
            base_x, base_y = 0.3, 0.4
        elif i < 160:  # Saccade
            progress = (i - 150) / 10
            base_x = 0.3 + 0.25 * progress
            base_y = 0.4 + 0.1 * progress
        elif i < 300:  # Second fixation (center-right)
            base_x, base_y = 0.55, 0.5
        elif i < 310:  # Another saccade
            progress = (i - 300) / 10
            base_x = 0.55 + 0.15 * progress
            base_y = 0.5 - 0.2 * progress
        else:  # Third fixation (top-right)
            base_x, base_y = 0.7, 0.3
        
        # Add natural jitter
        x = base_x + random.gauss(0, 0.008)
        y = base_y + random.gauss(0, 0.008)
        
        # Occasional blinks (2% chance)
        valid = random.random() > 0.02
        
        if not valid:
            x, y = 0.0, 0.0
        
        gaze_points.append(RawGazePointSchema(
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
    print("=" * 70)
    print("GAZE PREPROCESSING TEST WITH DATABASE")
    print("=" * 70)
    print()
    
    # Initialize database
    print("1. Initializing database connection...")
    database.initialize()
    db = database.get_session()
    
    try:
        # Create a test session
        print("2. Creating test session...")
        session = db_service.create_session(
            db,
            participant_id="TEST_PREPROCESSING",
            eye_tracker_model="Simulated",
            session_metadata={"purpose": "preprocessing_test", "timestamp": datetime.utcnow().isoformat()}
        )
        print(f"   ✓ Session created: {session.session_id} (DB ID: {session.id})")
        print()
        
        # Generate synthetic gaze data
        print("3. Generating synthetic gaze data...")
        gaze_points = generate_synthetic_gaze_data(n_samples=500)
        print(f"   ✓ Generated {len(gaze_points)} gaze points")
        print()
        
        # Save raw gaze events to database
        print("4. Saving raw gaze events to database...")
        saved_count = 0
        for point in gaze_points:
            db_service.save_gaze_event(
                db,
                session_id=session.id,
                timestamp=point.timestamp,
                x=point.x,
                y=point.y,
                screen_x=point.screen_x,
                screen_y=point.screen_y,
                left_validity=point.left_validity,
                right_validity=point.right_validity
            )
            saved_count += 1
        print(f"   ✓ Saved {saved_count} raw gaze events")
        print()
        
        # Run preprocessing
        print("5. Running preprocessing pipeline...")
        preprocessing_service = PreprocessingService(db)
        
        result = preprocessing_service.preprocess_gaze_data(
            session_id=session.session_id,
            gaze_points=gaze_points,
            trial_id="test_trial_1",
            velocity_threshold=30.0,
            missing_threshold=0.4,
            save_to_db=True
        )
        print(f"   ✓ {result.message}")
        print()
        
        # Display quality metrics
        print("6. QUALITY METRICS:")
        print("-" * 70)
        metrics = result.quality_metrics
        print(f"   Total samples:        {metrics.total_samples}")
        print(f"   Valid samples:        {metrics.valid_samples}")
        print(f"   Missing percentage:   {metrics.missing_percentage * 100:.2f}%")
        print(f"   Trial valid:          {'✓ YES' if metrics.is_valid else '✗ NO'}")
        if metrics.rejection_reason:
            print(f"   Rejection reason:     {metrics.rejection_reason}")
        print(f"   Fixations detected:   {metrics.fixation_count}")
        print(f"   Saccades detected:    {metrics.saccade_count}")
        print()
        
        # Display fixations
        print("7. DETECTED FIXATIONS:")
        print("-" * 70)
        if result.fixations:
            for i, fix in enumerate(result.fixations, 1):
                print(f"   Fixation {i}:")
                print(f"     Duration:     {fix.duration:.1f} ms")
                print(f"     Position:     ({fix.x:.3f}, {fix.y:.3f})")
                if fix.screen_x:
                    print(f"     Screen pos:   ({fix.screen_x:.0f}, {fix.screen_y:.0f}) px")
                print(f"     Points:       {fix.point_count}")
                print(f"     Dispersion:   {fix.dispersion:.4f}")
                print()
        else:
            print("   No fixations detected")
            print()
        
        # Display saccades
        print("8. DETECTED SACCADES:")
        print("-" * 70)
        if result.saccades:
            for i, sac in enumerate(result.saccades, 1):
                print(f"   Saccade {i}:")
                print(f"     Duration:     {sac.duration:.1f} ms")
                print(f"     From:         ({sac.start_x:.3f}, {sac.start_y:.3f})")
                print(f"     To:           ({sac.end_x:.3f}, {sac.end_y:.3f})")
                print(f"     Amplitude:    {sac.amplitude:.2f}°")
                print(f"     Velocity:     {sac.velocity:.1f} deg/s")
                print()
        else:
            print("   No saccades detected")
            print()
        
        # Retrieve data from database to verify
        print("9. VERIFYING DATABASE STORAGE:")
        print("-" * 70)
        
        # Get fixations from database
        db_fixations = preprocessing_service.get_fixations_for_session(session.session_id)
        print(f"   ✓ Retrieved {len(db_fixations)} fixations from database")
        
        # Get quality metrics from database
        db_metrics = preprocessing_service.get_quality_metrics_for_session(session.session_id)
        print(f"   ✓ Retrieved {len(db_metrics)} quality metric records from database")
        print()
        
        print("=" * 70)
        print("TEST COMPLETE!")
        print("=" * 70)
        print()
        print(f"Session ID: {session.session_id}")
        print(f"Database ID: {session.id}")
        print()
        print("To inspect the database:")
        print(f"  python scripts/inspect_db.py")
        print()
        print("To clean the database:")
        print(f"  python scripts/reset_database.py")
        print()
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()
        database.close()


if __name__ == "__main__":
    main()
