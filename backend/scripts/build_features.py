"""Create Silver (session-normalized) and Gold (ML feature) Parquet layers.

Prereq: Run `python -m scripts.export_to_parquet` first.

Usage:
    cd backend
    python -m scripts.build_features --bronze ../data/parquet --out ../data/features

Silver layer: fixation & regression enrichment per sample.
Gold layer: per (session_id, generation_id) aggregated features.
"""
from __future__ import annotations

import argparse
import logging
from pathlib import Path
import math
import pandas as pd
import numpy as np

logging.basicConfig(level=logging.INFO, format='[%(levelname)s] %(message)s')
logger = logging.getLogger('build_features')

FIX_VEL_THRESH = 0.02  # normalized units per ms (heuristic)
MIN_FIX_DUR_MS = 60
REGRESSION_X_THRESHOLD = 0.03  # fraction of normalized width backwards


def load_table(bronze_dir: Path, name: str) -> pd.DataFrame:
    parts = list(bronze_dir.glob(f"{name}*.parquet"))
    if not parts:
        logger.warning(f"No files found for table {name}")
        return pd.DataFrame()
    return pd.concat([pd.read_parquet(p) for p in parts], ignore_index=True)


def detect_fixations(gaze: pd.DataFrame) -> pd.DataFrame:
    if gaze.empty:
        return gaze
    gaze = gaze.sort_values('timestamp').reset_index(drop=True)
    # Estimate dt in ms assuming timestamp is microseconds epoch
    dt = gaze['timestamp'].diff().fillna(0) / 1000.0  # convert µs → ms
    dx = gaze['x'].diff().fillna(0)
    dy = gaze['y'].diff().fillna(0)
    vel = (np.hypot(dx, dy) / dt.replace(0, np.nan)).fillna(0)
    gaze['vel'] = vel
    state = (gaze['vel'] < FIX_VEL_THRESH).astype(int)
    groups = (state != state.shift(1)).cumsum()
    fix_id = -1 * np.ones(len(gaze), dtype=int)
    fixation_records = []
    for gid, chunk in gaze.groupby(groups):
        if chunk['vel'].mean() < FIX_VEL_THRESH:
            dur_ms = (chunk['timestamp'].iloc[-1] - chunk['timestamp'].iloc[0]) / 1000.0
            if dur_ms >= MIN_FIX_DUR_MS:
                fid = len(fixation_records)
                fix_id[chunk.index] = fid
                fixation_records.append({
                    'fixation_id': fid,
                    'start_ts': chunk['timestamp'].iloc[0],
                    'end_ts': chunk['timestamp'].iloc[-1],
                    'dur_ms': dur_ms,
                    'x_mean': chunk['x'].mean(),
                    'y_mean': chunk['y'].mean()
                })
    gaze['fixation_id'] = fix_id
    return gaze


def detect_regressions(gaze: pd.DataFrame) -> pd.DataFrame:
    # Assume reading roughly left→right increasing x; regression: fixation mean x decreases significantly
    if 'fixation_id' not in gaze.columns:
        return gaze
    fix_means = gaze[gaze['fixation_id'] >= 0].groupby('fixation_id')['x'].mean()
    regression_flags = {}
    prev_x = None
    for fid, x_mean in fix_means.items():
        if prev_x is not None and (prev_x - x_mean) > REGRESSION_X_THRESHOLD:
            regression_flags[fid] = True
        else:
            regression_flags[fid] = False
        prev_x = x_mean
    gaze['regression'] = gaze['fixation_id'].map(regression_flags).fillna(False)
    return gaze


def build_silver(bronze_dir: Path, out_dir: Path, write_csv: bool = False):
    gaze = load_table(bronze_dir, 'gaze_events')
    gens = load_table(bronze_dir, 'text_generations')
    sessions = load_table(bronze_dir, 'sessions')
    if gaze.empty:
        logger.warning('No gaze data; skipping Silver layer')
        return None

    # Map active generation by closest preceding timestamp (simplified)
    if not gens.empty:
        gens = gens.sort_values('timestamp')
        gens['gen_start_ts'] = gens['timestamp'].astype('int64')  # naive
    gaze = detect_fixations(gaze)
    gaze = detect_regressions(gaze)

    # Relative time per session
    if not sessions.empty and 'start_time' in sessions.columns:
        # sessions.start_time may be datetime; convert to int microseconds for diff
        start_map = {}
        for _, row in sessions.iterrows():
            st = row.get('start_time')
            if pd.isna(st):
                continue
            if not isinstance(st, (pd.Timestamp,)):
                try:
                    st = pd.to_datetime(st)
                except Exception:
                    continue
            start_map[row['id']] = int(st.value / 1000)  # ns → µs
        gaze['t_rel_ms'] = gaze.apply(lambda r: (r['timestamp'] - start_map.get(r['session_id'], r['timestamp']))/1000.0, axis=1)
    else:
        gaze['t_rel_ms'] = 0

    silver_file = out_dir / 'silver_gaze.parquet'
    gaze.to_parquet(silver_file, index=False)
    if write_csv:
        gaze.to_csv(out_dir / 'silver_gaze.csv', index=False)
    logger.info(f"Silver layer written: {silver_file} {'(+ CSV)' if write_csv else ''}")
    return gaze


def build_gold(gaze: pd.DataFrame, out_dir: Path, write_csv: bool = False):
    if gaze is None or gaze.empty:
        logger.warning('No Silver gaze; skipping Gold layer')
        return
    # Aggregate per session
    def agg(df):
        fix = df[df['fixation_id'] >= 0]
        reg = df[df['regression']]
        return pd.Series({
            'fixation_count': fix['fixation_id'].nunique(),
            'mean_fix_dur_ms': (fix.groupby('fixation_id')['timestamp'].apply(lambda s: (s.iloc[-1]-s.iloc[0])/1000.0).mean() if not fix.empty else 0),
            'regression_count': reg['fixation_id'].nunique(),
            'regression_ratio': 0 if fix.empty else reg['fixation_id'].nunique() / fix['fixation_id'].nunique(),
            'off_span_fix_ratio': 0 if fix.empty else fix[fix['span_id'].isna()]['fixation_id'].nunique() / fix['fixation_id'].nunique(),
            'entropy_span_focus': span_entropy(fix['span_id'])
        })

    gold = gaze.groupby('session_id').apply(agg).reset_index()
    gold_file = out_dir / 'gold_session_features.parquet'
    gold.to_parquet(gold_file, index=False)
    if write_csv:
        gold.to_csv(out_dir / 'gold_session_features.csv', index=False)
    logger.info(f"Gold layer written: {gold_file} {'(+ CSV)' if write_csv else ''}")


def span_entropy(series: pd.Series) -> float:
    vals = series.dropna()
    if vals.empty:
        return 0.0
    counts = vals.value_counts(normalize=True)
    return -float((counts * np.log(counts + 1e-9)).sum())


def main():
    parser = argparse.ArgumentParser(description='Build Silver & Gold feature layers')
    parser.add_argument('--bronze', default='../data/parquet', help='Path to bronze parquet directory')
    parser.add_argument('--out', default='../data/features', help='Output directory for feature layers')
    parser.add_argument('--csv', action='store_true', help='Also write CSV versions of silver and gold outputs')
    args = parser.parse_args()

    bronze_dir = Path(args.bronze)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    silver = build_silver(bronze_dir, out_dir, write_csv=args.csv)
    build_gold(silver, out_dir, write_csv=args.csv)


if __name__ == '__main__':
    main()
