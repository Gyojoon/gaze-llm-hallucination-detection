import sys
import logging
from pathlib import Path
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import uvicorn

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

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("=" * 60)
    logger.info("GAZE-BASED LLM HALLUCINATION DETECTION - STARTING UP")
    logger.info("=" * 60)
    logger.info("Initializing database...")
    database.initialize()
    logger.info("Initializing consent database...")
    consent_database.initialize()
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
    try:
        while True:
            data = await websocket.receive_json()
            await tobii_service.process_external_gaze(data)
    except WebSocketDisconnect:
        logger.info("Gaze Ingest client disconnected")
    except Exception as e:
        logger.error(f"Gaze Ingest error: {e}")

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8002, reload=True)
