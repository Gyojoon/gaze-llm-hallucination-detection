"""
Test script to verify questionnaire submission flow.
Run this to simulate a frontend submission and verify it's stored.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8002"

def test_full_flow():
    print("=" * 60)
    print("TESTING QUESTIONNAIRE SUBMISSION FLOW")
    print("=" * 60)
    
    # Step 1: Create a session
    print("\n1️⃣  Creating session...")
    session_resp = requests.post(
        f"{BASE_URL}/api/sessions",
        json={
            "participant_id": "TEST-PARTICIPANT-001",
            "session_metadata": {"test": True, "timestamp": datetime.now().isoformat()}
        }
    )
    session_resp.raise_for_status()
    session_data = session_resp.json()
    session_id = session_data["id"]
    print(f"   ✅ Session created: ID={session_id}, UUID={session_data['session_id']}")
    
    # Step 2: Submit a questionnaire response
    print("\n2️⃣  Submitting questionnaire response...")
    q_payload = {
        "session_id": session_id,
        "trial_id": "L1-Q1-hallucinated",
        "q1_contains_errors": "yes",
        "q2_confidence": 4,
        "q3_extent": "some_parts",
        "started_at_ms": 1733250000000.0,
        "finished_reading_at_ms": 1733250005000.0,
        "submitted_at_ms": 1733250010000.0
    }
    q_resp = requests.post(
        f"{BASE_URL}/api/experiment/questionnaire",
        json=q_payload
    )
    q_resp.raise_for_status()
    q_data = q_resp.json()
    print(f"   ✅ Questionnaire saved: ID={q_data['id']}")
    
    # Step 3: Verify it's in the database
    print("\n3️⃣  Verifying database storage...")
    from app.database.database import database
    from sqlalchemy import text
    database.initialize()
    
    with database.session_scope() as db:
        result = db.execute(
            text("SELECT * FROM questionnaire_responses WHERE id = :qid"),
            {"qid": q_data['id']}
        )
        row = result.fetchone()
        if row:
            print(f"   ✅ Found in DB:")
            print(f"      Session: {row.session_id}")
            print(f"      Trial: {row.trial_id}")
            print(f"      Q1: {row.q1_contains_errors}")
            print(f"      Q2: {row.q2_confidence}")
            print(f"      Q3: {row.q3_extent}")
            print(f"      Timestamp: {row.timestamp}")
        else:
            print(f"   ❌ NOT found in database!")
            return False
    
    database.close()
    
    print("\n" + "=" * 60)
    print("✅ ALL TESTS PASSED")
    print("=" * 60)
    return True

if __name__ == "__main__":
    try:
        success = test_full_flow()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ TEST FAILED: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
