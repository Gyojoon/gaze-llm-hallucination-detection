import sys
import logging
from pathlib import Path
from dotenv import load_dotenv
from contextlib import asynccontextmanager
import time
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import uvicorn
from sqlalchemy.exc import ProgrammingError

# Load environment variables
load_dotenv()

# Setup logging first
from app.config.logging_config import setup_logging
setup_logging()
logger = logging.getLogger(__name__)

# Add vendor directory to sys.path to allow importing tobii_research
vendor_path = Path(__file__).parent.parent / "vendor"
sys.path.append(str(vendor_path))

from app.api import endpoints
from app.services.tobii_service import tobii_service
from app.database.database import database, consent_database
from app.database.service import db_service

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("=" * 60)
    logger.info("GAZE-BASED LLM HALLUCINATION DETECTION - STARTING UP")
    logger.info("=" * 60)
    logger.info("Initializing database...")
    database.initialize()
    logger.info("Initializing consent database...")
    try:
        consent_database.initialize()
    except RuntimeError as e:
        # Allow running without a separate consent DB in local/dev.
        logger.warning("Consent database not initialized: %s", str(e))
    logger.info("Initializing Tobii service...")
    tobii_service.initialize()
    logger.info("Application startup complete")
    logger.info("=" * 60)
    yield
    # Shutdown
    logger.info("Application shutting down...")
    database.close()
    consent_database.close()
    tobii_service.shutdown()

app = FastAPI(title="Gaze-Based LLM Hallucination Detection", lifespan=lifespan)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global exception handler for validation errors
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle Pydantic validation errors with detailed error information"""
    logger.error(f"Validation error on {request.url.path}: {exc}")
    errors = []
    for error in exc.errors():
        errors.append({
            "field": ".".join(str(x) for x in error["loc"][1:]),
            "type": error["type"],
            "message": error["msg"],
        })
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation error", "errors": errors},
    )

# Include API router
app.include_router(endpoints.router, prefix="/api")

@app.get("/")
async def root():
    """Root endpoint - redirects to API"""
    return {
        "message": "Gaze-Based LLM Hallucination Detection",
        "api": "/api/",
        "docs": "/docs",
        "websocket": "/ws/gaze"
    }

@app.get("/favicon.ico")
async def favicon():
    """Return 204 No Content for favicon to prevent 404 errors"""
    from fastapi.responses import Response
    return Response(status_code=204)

@app.get("/api/config")
async def get_config():
    """Return frontend configuration"""
    from app.config.settings import VERIFICATION_DWELL_TIME_MS
    return {
        "verificationDwellTimeMs": VERIFICATION_DWELL_TIME_MS
    }

@app.websocket("/ws/gaze")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("WebSocket client connected")
    try:
        async for gaze_data in tobii_service.gaze_stream():
            await websocket.send_json(gaze_data)
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")

@app.websocket("/ws/ingest_gaze")
async def ingest_gaze_endpoint(websocket: WebSocket):
    """Endpoint for local bridge to push gaze data to cloud."""
    await websocket.accept()
    logger.info("Gaze Ingest client connected")

    # Batch inserts to reduce DB overhead (important for Postgres/Supabase)
    batch_by_session: dict[int, list[dict]] = {}
    batch_size = 200
    flush_interval_s = 1.0
    last_flush = time.monotonic()

    # If persistence fails due to missing schema, keep streaming but stop trying to write.
    persistence_enabled = True
    persistence_disabled_logged = False

    def flush_batches():
        nonlocal batch_by_session, last_flush, persistence_enabled, persistence_disabled_logged
        if not batch_by_session:
            return

        if not persistence_enabled:
            batch_by_session = {}
            last_flush = time.monotonic()
            return
        try:
            db = database.get_session()
            try:
                for session_id, events in list(batch_by_session.items()):
                    if not events:
                        continue
                    db_service.save_gaze_events_bulk(db, session_id, events)
                batch_by_session = {}
            finally:
                db.close()
        except Exception as e:
            # Prevent infinite retries and runaway memory growth.
            batch_by_session = {}

            # If the table doesn't exist (common on fresh cloud DBs), disable persistence.
            # Keep streaming so the UI still works.
            message = str(e)
            is_missing_gaze_table = (
                isinstance(e, ProgrammingError)
                or "relation \"gaze_events\" does not exist" in message
                or "UndefinedTable" in message
            )
            if is_missing_gaze_table:
                persistence_enabled = False
                if not persistence_disabled_logged:
                    persistence_disabled_logged = True
                    logger.error(
                        "Gaze persistence disabled: database table 'gaze_events' is missing. "
                        "Run Alembic migrations (or redeploy) to enable gaze storage.",
                        exc_info=True,
                    )
            else:
                logger.error("Failed to persist ingested gaze batch", exc_info=True)
        finally:
            last_flush = time.monotonic()

    try:
        while True:
            data = await websocket.receive_json()

            processed = tobii_service.process_external_gaze(data)
            if not processed:
                continue

            session_id = processed.get("session_id")
            if not isinstance(session_id, int):
                # No active session yet; still allow streaming via /ws/gaze.
                continue

            event = {
                "timestamp": float(processed.get("timestamp")),
                "x": float(processed.get("x")),
                "y": float(processed.get("y")),
                "left_validity": processed.get("left_validity"),
                "right_validity": processed.get("right_validity"),
                "raw_data": processed.get("raw_data"),
                "span_id": processed.get("span_id"),
                "span_text": processed.get("span_text"),
            }
            bucket = batch_by_session.setdefault(session_id, [])
            bucket.append(event)

            now = time.monotonic()
            if len(bucket) >= batch_size or (now - last_flush) >= flush_interval_s:
                flush_batches()
    except WebSocketDisconnect:
        logger.info("Gaze Ingest client disconnected")
    except Exception as e:
        logger.error(f"Gaze Ingest error: {e}")
    finally:
        # Try to flush remaining events when the bridge disconnects
        try:
            flush_batches()
        except Exception:
            pass

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8002, reload=True)
