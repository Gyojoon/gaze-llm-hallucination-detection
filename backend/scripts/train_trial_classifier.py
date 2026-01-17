"""Train a simple trial-level classifier (hallucinated vs non-hallucinated) from pilot CSV exports.

Why trial-level?
- The current `pilot_data/` exports do not include span/AOI assignments (`span_id` is empty and `span_metrics` is {}),
  so true per-span (AOI) modeling isn't possible yet from these CSVs alone.

This script:
- Builds a feature table per (session_id, trial_id)
- Derives label from trial_id suffix: "-H" => 1, "-NH" => 0
- Trains a logistic regression with StandardScaler
- Evaluates with grouped CV by `session_id` to avoid participant/session leakage
- Writes per-trial predicted probabilities ("gaze uncertainty score")

Usage (from repo root):
    C:/Users/gugyo/.pyenv/pyenv-win/versions/3.10.11/python.exe -m backend.scripts.train_trial_classifier \
      --pilot-data pilot_data --out data/model_outputs

Outputs:
- metrics.json
- oof_predictions.csv
"""

from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler


LABEL_POSITIVE_SUFFIX = "-H"
LABEL_NEGATIVE_SUFFIX = "-NH"


@dataclass(frozen=True)
class Dataset:
    X: pd.DataFrame
    y: pd.Series
    groups: pd.Series
    meta: pd.DataFrame


def _read_csv(pilot_dir: Path, name: str) -> pd.DataFrame:
    path = pilot_dir / name
    if not path.exists():
        raise FileNotFoundError(f"Missing required file: {path}")
    return pd.read_csv(path)


def parse_trial_label(trial_id: str) -> Optional[int]:
    if not isinstance(trial_id, str):
        return None
    if trial_id.endswith(LABEL_POSITIVE_SUFFIX):
        return 1
    if trial_id.endswith(LABEL_NEGATIVE_SUFFIX):
        return 0
    return None


def build_trial_dataset(pilot_dir: Path) -> Dataset:
    trial = _read_csv(pilot_dir, "trial_gaze_data_rows.csv")
    qual = _read_csv(pilot_dir, "trial_quality_metrics_rows.csv")
    qresp = _read_csv(pilot_dir, "questionnaire_responses_rows.csv")

    # Defensive de-duplication: the exports can contain repeated (session_id, trial_id) rows.
    # For questionnaire responses we keep the latest by timestamp.
    if "timestamp" in qresp.columns:
        qresp = qresp.sort_values("timestamp").drop_duplicates(["session_id", "trial_id"], keep="last")
    else:
        qresp = qresp.drop_duplicates(["session_id", "trial_id"], keep="last")

    # For quality/trial tables, keep the latest by timestamp/created_at if present.
    if "timestamp" in qual.columns:
        qual = qual.sort_values("timestamp").drop_duplicates(["session_id", "trial_id"], keep="last")
    else:
        qual = qual.drop_duplicates(["session_id", "trial_id"], keep="last")

    if "created_at" in trial.columns:
        trial = trial.sort_values("created_at").drop_duplicates(["session_id", "trial_id"], keep="last")
    else:
        trial = trial.drop_duplicates(["session_id", "trial_id"], keep="last")

    # Base features from trial_gaze_data
    # Keep only columns that are plausibly informative and numeric.
    trial_features = trial[[
        "session_id",
        "trial_id",
        "reading_duration_ms",
        "raw_gaze_count",
        "fixation_count",
        "saccade_count",
        "missing_percentage",
        "mean_fixation_duration_ms",
        "total_fixation_time_ms",
        "total_samples",
        "valid_samples",
    ]].copy()

    # Quality features (same keys)
    qual_features = qual[[
        "session_id",
        "trial_id",
        "total_samples",
        "valid_samples",
        "missing_percentage",
        "fixation_count",
        "saccade_count",
        "mean_calibration_error",
        "is_valid",
    ]].copy()

    # Questionnaire / behavior labels
    beh = qresp[[
        "session_id",
        "trial_id",
        "q1_type",
        "q2_extent",
        "q3_confidence",
        "q4_mental_demand",
    ]].copy()

    # Merge (outer->inner to keep only trials that have gaze + questionnaire)
    df = trial_features.merge(
        qual_features,
        on=["session_id", "trial_id"],
        how="left",
        suffixes=("", "_qual"),
    ).merge(
        beh,
        on=["session_id", "trial_id"],
        how="inner",
    )

    # Label from trial_id encoding
    df["label"] = df["trial_id"].map(parse_trial_label)
    df = df[df["label"].notna()].copy()
    df["label"] = df["label"].astype(int)

    # Optional: filter out invalid trials if quality table says is_valid == False
    # If column missing or NaN, keep.
    if "is_valid" in df.columns:
        df = df[(df["is_valid"].isna()) | (df["is_valid"] == True)].copy()  # noqa: E712

    # Define a simple "doubtful" proxy at trial-level (not span-level):
    # participant reported any hallucination type.
    df["reported_hallucination"] = (df["q1_type"].astype(str).str.lower() != "no").astype(int)

    # Numeric feature selection
    feature_cols = [
        # from trial_gaze_data
        "reading_duration_ms",
        "raw_gaze_count",
        "fixation_count",
        "saccade_count",
        "missing_percentage",
        "mean_fixation_duration_ms",
        "total_fixation_time_ms",
        "total_samples",
        "valid_samples",
        # from quality metrics
        "missing_percentage_qual",
        "fixation_count_qual",
        "saccade_count_qual",
        "mean_calibration_error",
    ]

    # Some columns might not exist depending on export version
    feature_cols = [c for c in feature_cols if c in df.columns]

    # Convert to numeric; coerce errors to NaN
    for c in feature_cols:
        df[c] = pd.to_numeric(df[c], errors="coerce")

    # Drop rows where label missing; fill NaNs with median later in pipeline
    X = df[feature_cols].copy()
    y = df["label"].copy()
    groups = df["session_id"].copy()

    meta_cols = ["session_id", "trial_id", "label", "q1_type", "q3_confidence", "reported_hallucination"]
    meta = df[[c for c in meta_cols if c in df.columns]].copy()

    return Dataset(X=X, y=y, groups=groups, meta=meta)


def fit_and_evaluate(dataset: Dataset, n_splits: int = 5, seed: int = 42) -> Tuple[Dict, pd.DataFrame]:
    X = dataset.X.copy()

    # Drop columns that are entirely missing (median would be NaN)
    X = X.dropna(axis=1, how="all")

    y = dataset.y.to_numpy()
    groups = dataset.groups.to_numpy()

    # Model
    clf = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("lr", LogisticRegression(max_iter=5000, class_weight="balanced", random_state=seed)),
        ]
    )

    # Grouped CV (by session_id)
    splitter = GroupKFold(n_splits=min(n_splits, len(np.unique(groups))))

    oof_proba = np.full(shape=(len(X),), fill_value=np.nan, dtype=float)
    fold_metrics: List[Dict] = []

    for fold, (train_idx, test_idx) in enumerate(splitter.split(X, y, groups=groups), start=1):
        X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
        y_train, y_test = y[train_idx], y[test_idx]

        clf.fit(X_train, y_train)
        proba = clf.predict_proba(X_test)[:, 1]
        oof_proba[test_idx] = proba

        # Metrics (guard against single-class folds)
        m: Dict[str, float] = {"fold": float(fold), "n_test": float(len(test_idx))}
        if len(np.unique(y_test)) == 2:
            m["roc_auc"] = float(roc_auc_score(y_test, proba))
            m["pr_auc"] = float(average_precision_score(y_test, proba))
        else:
            m["roc_auc"] = float("nan")
            m["pr_auc"] = float("nan")
        fold_metrics.append(m)

    # Overall metrics
    valid = ~np.isnan(oof_proba)
    overall: Dict[str, float] = {
        "n": float(valid.sum()),
        "n_pos": float(y[valid].sum()),
        "n_neg": float((1 - y[valid]).sum()),
    }
    if len(np.unique(y[valid])) == 2:
        overall["roc_auc"] = float(roc_auc_score(y[valid], oof_proba[valid]))
        overall["pr_auc"] = float(average_precision_score(y[valid], oof_proba[valid]))

    # Correlations with confidence (trial-level proxy)
    out = dataset.meta.copy()
    out["gaze_uncertainty"] = oof_proba

    if "q3_confidence" in out.columns:
        # q3_confidence is likely 1-5; coerce numeric for correlation
        conf = pd.to_numeric(out["q3_confidence"], errors="coerce")
        if conf.notna().sum() >= 3:
            overall["spearman_uncertainty_vs_confidence"] = float(out["gaze_uncertainty"].corr(conf, method="spearman"))

    metrics = {
        "overall": overall,
        "folds": fold_metrics,
        "features": list(X.columns),
        "notes": {
            "label_rule": "trial_id endswith '-H' => 1, endswith '-NH' => 0",
            "cv": "GroupKFold by session_id",
            "trial_level_only": True,
        },
    }

    return metrics, out


def main() -> None:
    parser = argparse.ArgumentParser(description="Trial-level hallucination classifier (pilot_data)")
    parser.add_argument("--pilot-data", type=str, default="pilot_data", help="Path to pilot_data folder")
    parser.add_argument("--out", type=str, default="data/model_outputs", help="Output directory")
    parser.add_argument("--splits", type=int, default=5, help="Number of GroupKFold splits")
    args = parser.parse_args()

    pilot_dir = Path(args.pilot_data)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    dataset = build_trial_dataset(pilot_dir)
    metrics, oof = fit_and_evaluate(dataset, n_splits=args.splits)

    (out_dir / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    oof.to_csv(out_dir / "oof_predictions.csv", index=False)

    print(f"Wrote: {out_dir / 'metrics.json'}")
    print(f"Wrote: {out_dir / 'oof_predictions.csv'}")
    if "roc_auc" in metrics.get("overall", {}):
        print(f"ROC-AUC: {metrics['overall']['roc_auc']:.3f}")
        print(f"PR-AUC:  {metrics['overall']['pr_auc']:.3f}")


if __name__ == "__main__":
    main()
