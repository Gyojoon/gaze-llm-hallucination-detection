from sqlalchemy import create_engine
from sqlalchemy import inspect
from sqlalchemy.orm import sessionmaker, Session as SQLSession
from contextlib import contextmanager
from pathlib import Path
import logging

from app.database.models import Base
from app.database.consent_models import ConsentBase
from app.config.settings import DATABASE_URL, CONSENT_DATABASE_URL

logger = logging.getLogger(__name__)


class Database:
    """Database connection and session manager.
    
    Manages the main database for experiment data.
    """
    
    def __init__(self, database_url: str = None):
        """Initialize database connection.
        
        Args:
            database_url: SQLAlchemy database URL. If None, uses settings.
        """
        self.database_url = database_url or DATABASE_URL
        self.engine = None
        self.SessionLocal = None
        
    def initialize(self):
        """Create database engine and session factory.

        Schema management is handled via Alembic migrations (no runtime create_all).
        """
        logger.info(f"Initializing database: {self.database_url}")
        
        # Create engine with connection pooling
        self.engine = create_engine(
            self.database_url,
            connect_args={"check_same_thread": False} if "sqlite" in self.database_url else {},
            pool_pre_ping=True,
            echo=True  # Set to True for SQL debugging
        )

        # Safety net for deployments where Alembic migrations haven't been applied.
        # We rely on these tables for ingestion + preprocessing; if they're missing,
        # create them so the experiment can still run.
        try:
            inspector = inspect(self.engine)
            missing_tables = []

            # Minimal set of tables required for core data collection + preprocessing.
            # Note: we still prefer Alembic for schema management; this is a runtime fallback.
            required_models = {
                "sessions": "Session",
                "gaze_events": "GazeEvent",
                "trial_gaze_points": "TrialGazePoint",
                "trial_gaze_data": "TrialGazeData",
                "trial_quality_metrics": "TrialQualityMetrics",
                "fixations": "Fixation",
                "saccades": "Saccade",
                "user_gaze_data": "UserGazeData",
            }

            for table_name, model_name in required_models.items():
                if not inspector.has_table(table_name):
                    missing_tables.append(table_name)

            if missing_tables:
                logger.warning(
                    "Database is missing required tables %s. Creating them automatically "
                    "(check your Alembic migrations/deploy step).",
                    missing_tables,
                )
                from app.database import models as db_models

                # Create in a safe order (FK dependencies)
                for model_name in [
                    "Session",
                    "GazeEvent",
                    "TrialGazePoint",
                    "TrialGazeData",
                    "TrialQualityMetrics",
                    "Fixation",
                    "Saccade",
                    "UserGazeData",
                ]:
                    model = getattr(db_models, model_name, None)
                    if model is not None:
                        model.__table__.create(self.engine, checkfirst=True)
        except Exception:
            logger.error("Failed while ensuring required tables exist", exc_info=True)
        
        # Create session factory
        self.SessionLocal = sessionmaker(
            autocommit=False,
            autoflush=False,
            bind=self.engine
        )
        logger.info("Database initialized (schema via Alembic)")
        
    def get_session(self) -> SQLSession:
        """Get a new database session.
        
        Returns:
            SQLAlchemy Session instance
        """
        if not self.SessionLocal:
            raise RuntimeError("Database not initialized. Call initialize() first.")
        return self.SessionLocal()
    
    @contextmanager
    def session_scope(self):
        """Provide a transactional scope around a series of operations.
        
        Yields:
            SQLAlchemy Session
            
        Example:
            with db.session_scope() as session:
                session.add(obj)
                session.commit()
        """
        session = self.get_session()
        try:
            yield session
            session.commit()
        except Exception as e:
            session.rollback()
            logger.error(f"Database error: {e}")
            raise
        finally:
            session.close()
    
    def close(self):
        """Close database connections."""
        if self.engine:
            self.engine.dispose()
            logger.info("Database connections closed")


class ConsentDatabase:
    """Separate database connection for consent signatures (PII)."""

    def __init__(self, database_url: str = None):
        self.database_url = database_url or CONSENT_DATABASE_URL
        self.engine = None
        self.SessionLocal = None

    def initialize(self):
        if not self.database_url:
            raise RuntimeError(
                "CONSENT_DATABASE_URL is not configured. Set CONSENT_DATABASE_URL to enable consent signature storage."
            )
        logger.info("Initializing consent database connection (Supabase pooler)...")
        self.engine = create_engine(
            self.database_url,
            pool_pre_ping=True,
            echo=False,
        )
        self.SessionLocal = sessionmaker(
            autocommit=False,
            autoflush=False,
            bind=self.engine,
        )
        logger.info("Consent database initialized (schema via Alembic)")

    def get_session(self) -> SQLSession:
        if not self.SessionLocal:
            raise RuntimeError("Consent database not initialized. Call initialize() first.")
        return self.SessionLocal()

    @contextmanager
    def session_scope(self):
        session = self.get_session()
        try:
            yield session
            session.commit()
        except Exception as e:
            session.rollback()
            logger.error(f"Consent DB error: {e}")
            raise
        finally:
            session.close()

    def close(self):
        if self.engine:
            self.engine.dispose()
            logger.info("Consent database connections closed")


# Global database instances
database = Database()
consent_database = ConsentDatabase()


def get_db():
    """Dependency for FastAPI routes to get database session.
    
    Yields:
        SQLAlchemy Session
    """
    db = database.get_session()
    try:
        yield db
    finally:
        db.close()


def get_consent_db():
    """FastAPI dependency to get a consent DB session."""
    if not consent_database.database_url:
        # Avoid failing at import time; fail only when the dependency is actually used.
        from fastapi import HTTPException

        raise HTTPException(
            status_code=500,
            detail="CONSENT_DATABASE_URL is not configured on the server",
        )
    db = consent_database.get_session()
    try:
        yield db
    finally:
        db.close()
