from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api import endpoints
from app.database.database import get_db
from app.database.models import Base, Session as SessionModel, TrialGazePoint
from app.services.preprocessing_service import PreprocessingService
from app.services.gaze_preprocessing import Fixation as PreprocessFixation, Saccade as PreprocessSaccade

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


def test_submit_questionnaire_accepts_empty_gaze_array():
    # Arrange: seed a session required by the endpoint
    with TestingSessionLocal() as db:
        session = SessionModel(session_id="session-1", participant_id="p-1")
        db.add(session)
        db.commit()
        db.refresh(session)

    payload = {
        "session_id": session.id,
        "trial_id": "trial-1",
        "q1_hallucinated": None,
        "q1_hallucinated_asked": False,
        "trial_block": 1,
        "q2_mental_demand": 10,
        "started_at_ms": 1000,
        "finished_reading_at_ms": 1500,
        "submitted_at_ms": 2000,
        "trial_gaze_points": [],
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
        gaze_records = db.query(TrialGazePoint).all()
        assert len(gaze_records) == 0


def test_preprocessing_persists_fixations_and_saccades_with_numpy_scalars():
    import numpy as np
    from types import SimpleNamespace
    from app.database import models

    # Arrange: seed session (endpoint-independent; we call the service directly)
    with TestingSessionLocal() as db:
        session = SessionModel(session_id="session-preprocess", participant_id="p-1")
        db.add(session)
        db.commit()
        db.refresh(session)

        svc = PreprocessingService(db)

        quality = SimpleNamespace(
            total_samples=np.int64(10),
            valid_samples=np.int64(9),
            missing_percentage=np.float64(0.1),
            mean_calibration_error=np.float64(0.5),
            is_valid=True,
            rejection_reason=None,
        )

        fix = PreprocessFixation(
            start_time=np.float64(1000.0),
            end_time=np.float64(2000.0),
            duration=np.float64(100.0),
            x=np.float64(0.4),
            y=np.float64(0.6),
            screen_x=np.float64(800.0),
            screen_y=np.float64(600.0),
            point_count=np.int64(5),
            dispersion=np.float64(0.01),
        )
        # Optional attribute used by downstream analytics
        fix.span_id = "span-1"  # type: ignore[attr-defined]

        sac = PreprocessSaccade(
            start_time=np.float64(2000.0),
            end_time=np.float64(2100.0),
            duration=np.float64(10.0),
            start_x=np.float64(0.4),
            start_y=np.float64(0.6),
            end_x=np.float64(0.5),
            end_y=np.float64(0.6),
            amplitude=np.float64(1.0),
            velocity=np.float64(120.0),
        )

        # Act
        svc._save_preprocessing_results(
            session_id=session.session_id,
            trial_id="trial-1",
            quality_metrics=quality,
            fixations=[fix],
            saccades=[sac],
        )

        # Assert
        assert db.query(models.Fixation).count() == 1
        assert db.query(models.Saccade).count() == 1
        assert db.query(models.TrialQualityMetrics).count() == 1

        fixation_row = db.query(models.Fixation).first()
        assert fixation_row is not None
        assert fixation_row.span_id == "span-1"
