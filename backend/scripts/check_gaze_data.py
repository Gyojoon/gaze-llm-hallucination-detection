"""
Script to check if gaze data is being collected properly.
Run this after performing a few trials in the experiment.
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import func, desc
from app.database.database import database
from app.database.models import Session, GazeEvent, TrialGazeData, QuestionnaireGazeData

def main():
    database.initialize()
    
    print("\n" + "="*70)
    print("GAZE DATA COLLECTION DIAGNOSTIC")
    print("="*70 + "\n")
    
    with database.session_scope() as db:
        # Check sessions
        session_count = db.query(func.count(Session.id)).scalar()
        print(f"📊 Total Sessions: {session_count}")
        
        if session_count == 0:
            print("\n⚠️  No sessions found. Start the experiment first!")
            return
        
        # Get most recent session
        recent_session = db.query(Session).order_by(desc(Session.start_time)).first()
        print(f"\n🔍 Most Recent Session:")
        print(f"   ID: {recent_session.id}")
        print(f"   Session ID: {recent_session.session_id}")
        print(f"   Participant: {recent_session.participant_id or 'N/A'}")
        print(f"   Started: {recent_session.start_time}")
        print(f"   Eye Tracker: {recent_session.eye_tracker_model or 'Not connected'}")
        
        # Check gaze events
        gaze_count = db.query(func.count(GazeEvent.id)).filter(
            GazeEvent.session_id == recent_session.id
        ).scalar()
        print(f"\n👁️  Raw Gaze Events: {gaze_count:,}")
        
        if gaze_count > 0:
            # Sample some gaze data
            sample = db.query(GazeEvent).filter(
                GazeEvent.session_id == recent_session.id
            ).limit(5).all()
            
            print("\n   Sample gaze events:")
            for event in sample:
                print(f"   - Time: {event.timestamp:.0f}, Position: ({event.x:.3f}, {event.y:.3f}), "
                      f"Valid: L={event.left_validity}, R={event.right_validity}")
        else:
            print("\n   ⚠️  No raw gaze events found!")
            print("   Possible issues:")
            print("   1. GazeOverlay component not mounted in ExperimentRunner")
            print("   2. WebSocket connection not established")
            print("   3. Gaze buffering not started")
        
        # Check trial gaze data
        trial_count = db.query(func.count(TrialGazeData.id)).filter(
            TrialGazeData.session_id == recent_session.id
        ).scalar()
        print(f"\n📝 Trial Gaze Data Records: {trial_count}")
        
        if trial_count > 0:
            trials = db.query(TrialGazeData).filter(
                TrialGazeData.session_id == recent_session.id
            ).all()
            
            print("\n   Trial summaries:")
            for trial in trials:
                print(f"   - {trial.trial_id}:")
                print(f"     Duration: {trial.reading_duration_ms:.0f}ms")
                print(f"     Raw gaze points: {trial.raw_gaze_count}")
                print(f"     Fixations: {trial.fixation_count}")
                print(f"     Saccades: {trial.saccade_count}")
                print(f"     Valid: {trial.is_valid}")
                if not trial.is_valid:
                    print(f"     Reason: {trial.rejection_reason}")
        else:
            print("\n   ℹ️  No trial data processed yet (normal if trials not completed)")
        
        # Check questionnaire gaze data
        q_gaze_count = db.query(func.count(QuestionnaireGazeData.id)).filter(
            QuestionnaireGazeData.session_id == recent_session.id
        ).scalar()
        print(f"\n❓ Questionnaire Gaze Data Records: {q_gaze_count}")
        
        if q_gaze_count > 0:
            q_data = db.query(QuestionnaireGazeData).filter(
                QuestionnaireGazeData.session_id == recent_session.id
            ).all()
            
            print("\n   Questionnaire gaze summaries:")
            for qd in q_data:
                print(f"   - {qd.trial_id}:")
                print(f"     Duration: {qd.questionnaire_duration_ms:.0f}ms")
                print(f"     Gaze points: {qd.raw_gaze_count}")
        
        print("\n" + "="*70)
        print("DIAGNOSTIC SUMMARY")
        print("="*70)
        
        if gaze_count == 0:
            print("\n❌ ISSUE DETECTED: No gaze data being collected!")
            print("\nTroubleshooting steps:")
            print("1. Check if GazeOverlay is rendered in ExperimentRunner component")
            print("2. Verify VITE_GAZE_WS_URL is set (should be ws://localhost:8002/ws/gaze)")
            print("3. Check browser console for WebSocket connection errors")
            print("4. Verify eye tracker is connected (check /api/eye_tracker_status)")
            print("5. Check backend logs for Tobii service initialization")
        elif trial_count == 0:
            print(f"\n✅ Gaze data IS being collected ({gaze_count:,} events)")
            print("⚠️  But no trials completed yet")
            print("\nThis is normal if you haven't clicked 'Done Reading' on any trial yet.")
        else:
            print(f"\n✅ Everything working! {gaze_count:,} gaze events, {trial_count} trials processed")
        
        print("\n")
    
    database.close()

if __name__ == "__main__":
    main()
