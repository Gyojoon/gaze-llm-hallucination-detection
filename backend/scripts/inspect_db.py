"""
Inspect database schema and show recent records.
Run from backend directory.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import inspect, text
from app.database.database import database

def main():
    database.initialize()
    inspector = inspect(database.engine)
    
    print("=" * 60)
    print("DATABASE TABLES")
    print("=" * 60)
    
    tables = inspector.get_table_names()
    for table in sorted(tables):
        print(f"\n📊 {table}")
        columns = inspector.get_columns(table)
        for col in columns:
            nullable = "NULL" if col['nullable'] else "NOT NULL"
            print(f"   - {col['name']:<30} {col['type']!s:<20} {nullable}")
    
    print("\n" + "=" * 60)
    print("RECENT RECORDS")
    print("=" * 60)
    
    # Show sessions
    with database.session_scope() as session:
        result = session.execute(text("SELECT id, session_id, participant_id, start_time FROM sessions ORDER BY id DESC LIMIT 5"))
        rows = result.fetchall()
        if rows:
            print("\n📝 Recent Sessions:")
            for row in rows:
                print(f"   ID {row[0]}: {row[1]} | Participant: {row[2]} | Started: {row[3]}")
        else:
            print("\n📝 No sessions found")
    
    # Show questionnaire responses
    with database.session_scope() as session:
        result = session.execute(text("SELECT id, session_id, trial_id, q1_contains_errors, q2_confidence, timestamp FROM questionnaire_responses ORDER BY id DESC LIMIT 5"))
        rows = result.fetchall()
        if rows:
            print("\n📋 Recent Questionnaire Responses:")
            for row in rows:
                print(f"   ID {row[0]}: Session {row[1]} | Trial: {row[2]} | Q1: {row[3]} | Confidence: {row[4]} | {row[5]}")
        else:
            print("\n📋 No questionnaire responses yet")
    
    # Show gaze events count
    with database.session_scope() as session:
        result = session.execute(text("SELECT COUNT(*) FROM gaze_events"))
        count = result.scalar()
        print(f"\n👁️  Total gaze events: {count:,}")
    
    database.close()

if __name__ == "__main__":
    main()
