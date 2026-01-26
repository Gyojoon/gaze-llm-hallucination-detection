"""Backfill (materialize) user_gaze_data for existing sessions.

Why this exists:
- user_gaze_data is derived from trial_gaze_data, fixations, and saccades.
- If aggregation wasn't called at runtime (older deployments / different code paths),
  the user_gaze_data table can remain empty even though trial_gaze_data is present.

Usage (PowerShell):
  cd backend
  C:/Users/gugyo/.pyenv/pyenv-win/versions/3.10.11/python.exe -m scripts.backfill_user_gaze_data

Optional env vars:
  DATABASE_URL=...  (same as backend/app/config/settings.py)
  SESSION_ID=123    (only backfill one session)
"""

from __future__ import annotations

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config.settings import DATABASE_URL
from app.database import models
from app.services.preprocessing_service import PreprocessingService


def main() -> None:
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {},
        pool_pre_ping=True,
    )
    SessionLocal = sessionmaker(bind=engine)

    session_id_env = os.getenv("SESSION_ID")

    with SessionLocal() as db:
        svc = PreprocessingService(db)

        if session_id_env:
            session_ids = [int(session_id_env)]
        else:
            session_ids = [sid for (sid,) in db.query(models.Session.id).order_by(models.Session.id).all()]

        updated = 0
        for sid in session_ids:
            svc.aggregate_user_gaze_data(sid)
            updated += 1

        print(f"Backfilled user_gaze_data for {updated} session(s).")


if __name__ == "__main__":
    main()
