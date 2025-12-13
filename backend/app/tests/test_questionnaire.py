from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api import endpoints
from app.database.database import get_db
from app.database.models import Base, Session as SessionModel, QuestionnaireGazeData

# Configure an in-memory database for isolated testing
from sqlalchemy.pool import StaticPool

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)

# Override the database dependency to use the in-memory DB

def override_get_db():
    # Ensure schema exists for in-memory SQLite
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


# Build a lightweight FastAPI app for the router under test
app = FastAPI()
app.dependency_overrides[get_db] = override_get_db
app.include_router(endpoints.router, prefix="/api")

# Enforce a predictable API key for the PII-protected endpoints
endpoints.PII_API_KEY = "test-key"
client = TestClient(app)


def test_submit_questionnaire_persists_empty_gaze_array():
    # Arrange: seed a session required by the endpoint
    with TestingSessionLocal() as db:
        session = SessionModel(session_id="session-1", participant_id="p-1")
        db.add(session)
        db.commit()
        db.refresh(session)

    payload = {
        "session_id": session.id,
        "trial_id": "trial-1",
        "q1_type": "no",
        "q2_extent": None,
        "q3_confidence": 3,
        "started_at_ms": 1000,
        "finished_reading_at_ms": 1500,
        "submitted_at_ms": 2000,
        "questionnaire_start_time_ms": 1800,
        "questionnaire_gaze_points": [],
    }

    # Act
    resp = client.post(
        "/api/experiment/questionnaire",
        json=payload,
        headers={"x-api-key": "test-key"},
    )

    # Assert
    assert resp.status_code == 200, resp.text

    with TestingSessionLocal() as db:
        gaze_records = db.query(QuestionnaireGazeData).all()
        assert len(gaze_records) == 1
        saved = gaze_records[0]
        assert saved.raw_gaze_count == 0
        assert saved.total_samples == 0
        assert saved.valid_samples == 0
        assert saved.missing_percentage == 1.0
        assert saved.questionnaire_duration_ms == 200.0
