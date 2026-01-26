#!/usr/bin/env python3
"""
Script to reset and initialize the database.
This will drop all existing tables and recreate them with the updated schema.
"""
import sys
from pathlib import Path

# Add backend directory to path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy import inspect
from alembic import command
from alembic.config import Config

from app.database.database import database
from app.database.models import Base
from app.config.settings import DATABASE_URL
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def reset_database():
    """Drop all tables and recreate them."""
    logger.info("=" * 60)
    logger.info("DATABASE RESET SCRIPT")
    logger.info("=" * 60)
    logger.info(f"Database URL: {DATABASE_URL}")
    
    # Initialize database connection
    database.initialize()
    
    # Check existing tables
    inspector = inspect(database.engine)
    existing_tables = inspector.get_table_names()
    
    if existing_tables:
        logger.info(f"Found {len(existing_tables)} existing tables:")
        for table in existing_tables:
            logger.info(f"  - {table}")
        
        # Drop all tables
        logger.warning("Dropping all existing tables...")
        Base.metadata.drop_all(bind=database.engine)
        logger.info("All tables dropped")
    else:
        logger.info("No existing tables found")
    
    # Recreate schema via Alembic migrations.
    # This prevents legacy/unused ORM tables from being recreated just because
    # they still exist in SQLAlchemy metadata.
    logger.info("Recreating schema via Alembic migrations (upgrade head)...")
    alembic_ini = backend_dir / "alembic.ini"
    if not alembic_ini.exists():
        raise FileNotFoundError(f"Could not find alembic.ini at: {alembic_ini}")

    alembic_cfg = Config(str(alembic_ini))
    alembic_cfg.set_main_option("sqlalchemy.url", DATABASE_URL)
    command.upgrade(alembic_cfg, "head")
    
    # Verify tables were created
    inspector = inspect(database.engine)
    new_tables = inspector.get_table_names()
    logger.info(f"Successfully created {len(new_tables)} tables:")
    for table in new_tables:
        logger.info(f"  - {table}")
        
        # Show indexes for each table
        indexes = inspector.get_indexes(table)
        if indexes:
            logger.info(f"    Indexes:")
            for idx in indexes:
                logger.info(f"      - {idx['name']}: {idx['column_names']}")
    
    logger.info("=" * 60)
    logger.info("Database reset complete!")
    logger.info("=" * 60)


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Reset and initialize the database")
    parser.add_argument(
        "--force",
        action="store_true",
        help="Force reset without confirmation"
    )
    args = parser.parse_args()
    
    if not args.force:
        print("\n⚠️  WARNING: This will delete all existing data in the database!")
        print(f"Database: {DATABASE_URL}")
        response = input("\nAre you sure you want to continue? (yes/no): ")
        if response.lower() != "yes":
            print("Operation cancelled.")
            sys.exit(0)
    
    reset_database()
