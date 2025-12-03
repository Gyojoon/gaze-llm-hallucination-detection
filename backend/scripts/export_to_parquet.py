"""Export SQLite gaze study database tables to partitioned Parquet files.

Usage (PowerShell):
    cd backend
    python -m scripts.export_to_parquet --out ../data/parquet --overwrite

This script reads all ORM-declared tables and writes them out as Parquet.
Each table is optionally partitioned by session_id if present. This speeds
analytics and model training on per-session slices.
"""
from __future__ import annotations

import argparse
import logging
from pathlib import Path
from typing import Iterable

import pandas as pd
import json
from sqlalchemy import inspect

from app.config.settings import DATABASE_URL
from app.database.database import Database
from app.database import models

logger = logging.getLogger("export_to_parquet")
logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")


def chunk_query(session, model, chunk_size: int = 50_000):
    """Yield DataFrame chunks for large tables to keep memory stable."""
    pk = inspect(model).primary_key[0]
    last_id = 0
    while True:
        rows = (
            session.query(model)
            .filter(pk > last_id)
            .order_by(pk)
            .limit(chunk_size)
            .all()
        )
        if not rows:
            break
        df = pd.DataFrame([row_to_dict(r) for r in rows])
        last_id = getattr(rows[-1], pk.name)
        yield df
        if len(rows) < chunk_size:
            break


def row_to_dict(row) -> dict:
    data = {}
    for col in inspect(row.__class__).columns:
        val = getattr(row, col.name)
        data[col.name] = val
    return data


def _stringify_json(df: pd.DataFrame) -> pd.DataFrame:
    """Convert dict/list cells to JSON strings to avoid pyarrow nested schema issues.

    Arrow can fail if an object column contains heterogeneous or empty-struct dicts.
    We fall back to a pure string representation for robustness.
    """
    for col in df.columns:
        if df[col].dtype == object:
            if df[col].map(lambda v: isinstance(v, (dict, list))).any():
                df[col] = df[col].apply(lambda v: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v)
    return df


def export_table(session, model, out_dir: Path, partition_by: str | None, write_csv: bool = False):
    table_name = model.__tablename__
    logger.info(f"Exporting table {table_name} ...")
    first_chunk = True
    for df in chunk_query(session, model):
        if df.empty:
            continue
        # Convert timestamps
        for c in df.columns:
            if c.endswith("_time") or c.endswith("_timestamp"):
                # sessions.start_time/end_time are datetime already; keep them
                if not pd.api.types.is_datetime64_any_dtype(df[c]):
                    try:
                        df[c] = pd.to_datetime(df[c], errors="coerce", unit="s")
                    except Exception:
                        pass
        # Robustly stringify JSON-like columns to avoid Arrow struct issues
        df = _stringify_json(df)
        # Partition write
        if partition_by and partition_by in df.columns:
            for value, g in df.groupby(partition_by):
                file = out_dir / f"{table_name}_{partition_by}={value}.parquet"
                g = _stringify_json(g)
                g.to_parquet(file, index=False)
                if write_csv:
                    g.to_csv(file.with_suffix('.csv'), index=False)
        else:
            file = out_dir / f"{table_name}.parquet"
            df.to_parquet(file, index=False)
            if write_csv:
                df.to_csv(file.with_suffix('.csv'), index=False)
        first_chunk = False
    logger.info(f"Finished table {table_name}")


def detect_partition_column(model) -> str | None:
    # Prefer session_id (numeric FK) if present; else session_id string field from sessions
    cols = {c.name for c in inspect(model).columns}
    if "session_id" in cols:
        return "session_id"
    return None


def main():
    parser = argparse.ArgumentParser(description="Export SQLite DB → Parquet")
    parser.add_argument("--database", default=DATABASE_URL, help="SQLAlchemy DB URL")
    parser.add_argument("--out", default="../data/parquet", help="Output directory")
    parser.add_argument("--overwrite", action="store_true", help="Clear output directory before export")
    parser.add_argument("--csv", action="store_true", help="Also write CSV files alongside Parquet")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    if args.overwrite:
        for f in out_dir.glob("*.parquet"):
            f.unlink()
        logger.info("Cleared existing Parquet files")

    db = Database(args.database)
    db.initialize()
    with db.session_scope() as session:
        # Collect all ORM models defined in models module (exclude Base)
        model_classes: Iterable[type] = [
            m for m in vars(models).values()
            if getattr(m, "__tablename__", None) and m is not models.Base
        ]
        for model in model_classes:
            partition_col = detect_partition_column(model)
            export_table(session, model, out_dir, partition_col, write_csv=args.csv)

    db.close()
    logger.info("All tables exported successfully")


if __name__ == "__main__":
    main()
