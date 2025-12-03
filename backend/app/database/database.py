from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session as SQLSession
from contextlib import contextmanager
from pathlib import Path
import logging

from app.database.models import Base
from app.config.settings import DATABASE_URL

logger = logging.getLogger(__name__)


class Database:
    """Database connection and session manager."""
    
    def __init__(self, database_url: str = None):
        """Initialize database connection.
        
        Args:
            database_url: SQLAlchemy database URL. If None, uses settings.
        """
        self.database_url = database_url or DATABASE_URL
        self.engine = None
        self.SessionLocal = None
        
    def initialize(self):
        """Create database engine and tables."""
        logger.info(f"Initializing database: {self.database_url}")
        
        # Create engine with connection pooling
        self.engine = create_engine(
            self.database_url,
            connect_args={"check_same_thread": False} if "sqlite" in self.database_url else {},
            pool_pre_ping=True,
            echo=True  # Set to True for SQL debugging
        )
        
        # Create session factory
        self.SessionLocal = sessionmaker(
            autocommit=False,
            autoflush=False,
            bind=self.engine
        )
        
        # Create all tables
        Base.metadata.create_all(bind=self.engine)
        logger.info("Database tables created successfully")
        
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


# Global database instance
database = Database()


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
