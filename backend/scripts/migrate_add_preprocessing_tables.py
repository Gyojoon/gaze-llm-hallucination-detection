"""
Database migration script to add preprocessing tables.

This script adds the new tables for storing:
- Fixations
- Saccades  
- Trial quality metrics

Usage:
    python scripts/migrate_add_preprocessing_tables.py

Safety:
    This script creates tables directly (DDL). To avoid accidentally recreating
    deprecated tables in a live/remote database, it requires an explicit opt-in.
"""

import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database.database import database
from app.database.models import Fixation, Saccade, TrialQualityMetrics, Base
import logging
import os

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def migrate():
    """Add preprocessing tables to the database."""
    logger.info("Starting database migration for preprocessing tables...")

    if os.getenv("ALLOW_PREPROCESSING_TABLE_CREATE", "").lower() not in {"1", "true", "yes"}:
        raise RuntimeError(
            "Refusing to create preprocessing tables. Set ALLOW_PREPROCESSING_TABLE_CREATE=1 "
            "if you really intend to (e.g., for local dev/testing)."
        )
    
    try:
        # Initialize database connection
        logger.info("Initializing database connection...")
        database.initialize()
        
        # Create only the new tables
        # This won't affect existing tables
        logger.info("Creating fixations table...")
        Fixation.__table__.create(database.engine, checkfirst=True)
        
        logger.info("Creating saccades table...")
        Saccade.__table__.create(database.engine, checkfirst=True)
        
        logger.info("Creating trial_quality_metrics table...")
        TrialQualityMetrics.__table__.create(database.engine, checkfirst=True)
        
        logger.info("Migration completed successfully!")
        logger.info("New tables added:")
        logger.info("  - fixations")
        logger.info("  - saccades")
        logger.info("  - trial_quality_metrics")
        
    except Exception as e:
        logger.error(f"Migration failed: {e}")
        raise
    finally:
        # Clean up
        database.close()


if __name__ == "__main__":
    migrate()
