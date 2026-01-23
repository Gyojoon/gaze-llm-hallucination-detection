"""
Migrate existing signatures from main DB demographics to consent DB.
Run after applying Alembic migration 007.
"""
import logging
import sys
from pathlib import Path
from dotenv import load_dotenv

# Ensure backend package is importable
REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))

load_dotenv()  # pick up DATABASE_URL/CONSENT_DATABASE_URL

from app.database.database import database, consent_database
from app.database.models import Demographics
from app.database.consent_models import ConsentSignature

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("migrate_consent_signatures")


def main():
    logger.info("Initializing databases...")
    database.initialize()
    consent_database.initialize()

    if not hasattr(Demographics, "signature"):
        logger.warning(
            "Demographics.signature is not present in the current schema. "
            "This migration is only applicable before Alembic revision 008."
        )
        return

    migrated = 0
    skipped = 0

    with database.session_scope() as db, consent_database.session_scope() as cdb:
        rows = db.query(Demographics).all()
        for row in rows:
            if not row.signature:
                skipped += 1
                continue
            exists = cdb.query(ConsentSignature).filter_by(session_id=row.session_id).first()
            if exists:
                skipped += 1
                continue
            cdb.add(ConsentSignature(session_id=row.session_id, signature=row.signature))
            migrated += 1
    logger.info(f"Migration complete: migrated={migrated}, skipped={skipped}")


if __name__ == "__main__":
    main()
