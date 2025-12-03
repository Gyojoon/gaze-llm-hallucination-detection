# Backend – FastAPI

This service exposes endpoints for the experiment and a WebSocket for gaze data.

## Run the backend

```powershell
cd "c:\Users\gugyo\OneDrive - TUM\gaze-llm-hallucination-detection\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload
```

## Endpoints

- `GET /api/health` – Health check
- `GET /api/config` – Frontend config
- `WS /ws/gaze` – WebSocket streaming gaze data
- `POST /api/experiment/questionnaire` – Persist Q1–Q3 responses

### Questionnaire payload

```json
{
  "session_id": 123,
  "trial_id": "L1-Q1-hallucinated",
  "q1_contains_errors": "yes|no|unsure",
  "q2_confidence": 1,
  "q3_extent": "small_detail|some_parts|half|most|almost_everything",
  "started_at_ms": 1733200000000,
  "finished_reading_at_ms": 1733200005000,
  "submitted_at_ms": 1733200010000
}
```

## Notes
- Database tables are initialized on startup; questionnaire responses are stored in `questionnaire_responses`.
- Replace the gaze WebSocket implementation with your Tobii Fusion Pro stream or mock as needed.
