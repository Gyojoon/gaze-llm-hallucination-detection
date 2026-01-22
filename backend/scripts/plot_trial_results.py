"""Create presentation-ready plots from trial-level model outputs.

Reads:
- data/model_outputs/oof_predictions.csv
- data/model_outputs/metrics.json (optional)

Writes PNGs to:
- data/model_outputs/figures/

Usage (from repo root):
    C:/Users/gugyo/.pyenv/pyenv-win/versions/3.10.11/python.exe -m backend.scripts.plot_trial_results \
      --in-csv data/model_outputs/oof_predictions.csv \
      --in-metrics data/model_outputs/metrics.json \
      --out-dir data/model_outputs/figures
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any, Dict, Optional

import numpy as np
import pandas as pd

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.metrics import (
    average_precision_score,
    precision_recall_curve,
    roc_auc_score,
    roc_curve,
)


def _maybe_read_json(path: Optional[Path]) -> Dict[str, Any]:
    if not path:
        return {}
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _style() -> None:
    sns.set_theme(style="whitegrid")
    plt.rcParams.update({
        "figure.dpi": 160,
        "savefig.dpi": 200,
        "font.size": 11,
        "axes.titlesize": 13,
        "axes.labelsize": 11,
        "legend.fontsize": 10,
    })


def _save(fig: plt.Figure, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.tight_layout()
    fig.savefig(out_path, bbox_inches="tight")
    plt.close(fig)


def plot_roc_pr(df: pd.DataFrame, out_dir: Path, title_suffix: str = "") -> None:
    y = df["label"].astype(int).to_numpy()
    p = df["gaze_uncertainty"].to_numpy()

    roc = roc_auc_score(y, p)
    pr = average_precision_score(y, p)

    fpr, tpr, _ = roc_curve(y, p)
    prec, rec, _ = precision_recall_curve(y, p)

    # ROC
    fig, ax = plt.subplots(figsize=(5.6, 4.2))
    ax.plot(fpr, tpr, lw=2, label=f"ROC-AUC = {roc:.3f}")
    ax.plot([0, 1], [0, 1], "--", color="gray", lw=1)
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.set_title(f"ROC Curve{title_suffix}")
    ax.legend(loc="lower right")
    _save(fig, out_dir / "roc_curve.png")

    # PR
    fig, ax = plt.subplots(figsize=(5.6, 4.2))
    ax.plot(rec, prec, lw=2, label=f"PR-AUC = {pr:.3f}")
    base = y.mean()
    ax.hlines(base, 0, 1, colors="gray", linestyles="--", lw=1, label=f"Baseline = {base:.2f}")
    ax.set_xlabel("Recall")
    ax.set_ylabel("Precision")
    ax.set_title(f"Precision–Recall Curve{title_suffix}")
    ax.legend(loc="lower left")
    _save(fig, out_dir / "pr_curve.png")


def plot_uncertainty_distributions(df: pd.DataFrame, out_dir: Path) -> None:
    # By ground-truth label
    fig, ax = plt.subplots(figsize=(6.2, 4.2))
    tmp = df.copy()
    tmp["Condition"] = tmp["label"].map({0: "NH (factual)", 1: "H (hallucinated)"})
    sns.boxplot(data=tmp, x="Condition", y="gaze_uncertainty", ax=ax)
    sns.stripplot(data=tmp, x="Condition", y="gaze_uncertainty", ax=ax, color="black", alpha=0.35, size=3)
    ax.set_ylabel("Predicted P(hallucination) = gaze uncertainty")
    ax.set_xlabel("")
    ax.set_title("Uncertainty by Experimental Condition")
    _save(fig, out_dir / "uncertainty_by_label.png")

    # By participant report
    if "reported_hallucination" in df.columns:
        fig, ax = plt.subplots(figsize=(6.2, 4.2))
        tmp = df.copy()
        tmp["Participant report"] = tmp["reported_hallucination"].map({0: "Reported: no", 1: "Reported: yes"})
        sns.boxplot(data=tmp, x="Participant report", y="gaze_uncertainty", ax=ax)
        sns.stripplot(data=tmp, x="Participant report", y="gaze_uncertainty", ax=ax, color="black", alpha=0.35, size=3)
        ax.set_ylabel("Predicted P(hallucination) = gaze uncertainty")
        ax.set_xlabel("")
        ax.set_title("Uncertainty vs Participant Report (q1_type != 'no')")
        _save(fig, out_dir / "uncertainty_by_participant_report.png")


def plot_uncertainty_vs_confidence(df: pd.DataFrame, out_dir: Path) -> None:
    if "q3_confidence" not in df.columns:
        return

    tmp = df.copy()
    tmp["confidence"] = pd.to_numeric(tmp["q3_confidence"], errors="coerce")
    tmp = tmp.dropna(subset=["confidence", "gaze_uncertainty"]).copy()
    if tmp.empty:
        return

    fig, ax = plt.subplots(figsize=(6.2, 4.2))
    sns.regplot(
        data=tmp,
        x="confidence",
        y="gaze_uncertainty",
        scatter_kws={"alpha": 0.45, "s": 30},
        line_kws={"color": "crimson", "lw": 2},
        ax=ax,
    )
    ax.set_xlabel("Self-reported confidence (q3_confidence)")
    ax.set_ylabel("Predicted P(hallucination) = gaze uncertainty")
    ax.set_title("Uncertainty vs Confidence")
    ax.set_xlim(0.5, 5.5)
    ax.set_ylim(-0.02, 1.02)
    _save(fig, out_dir / "uncertainty_vs_confidence.png")


def plot_session_variability(df: pd.DataFrame, out_dir: Path) -> None:
    # Per-session ROC-AUC bar chart
    rows = []
    for sid, g in df.groupby("session_id"):
        y = g["label"].astype(int).to_numpy()
        p = g["gaze_uncertainty"].to_numpy()
        if len(np.unique(y)) != 2:
            continue
        rows.append({
            "session_id": sid,
            "n": len(g),
            "roc_auc": roc_auc_score(y, p),
            "pr_auc": average_precision_score(y, p),
        })
    if not rows:
        return
    perf = pd.DataFrame(rows).sort_values("roc_auc", ascending=False)

    fig, ax = plt.subplots(figsize=(6.4, 4.2))
    sns.barplot(data=perf, x="session_id", y="roc_auc", ax=ax, color="#4C78A8")
    ax.set_ylim(0.0, 1.0)
    ax.set_xlabel("Session")
    ax.set_ylabel("ROC-AUC")
    ax.set_title("Performance Variability Across Sessions")
    _save(fig, out_dir / "roc_auc_by_session.png")


def main() -> None:
    parser = argparse.ArgumentParser(description="Plot trial-level model results")
    parser.add_argument("--in-csv", type=str, default="data/model_outputs/oof_predictions.csv")
    parser.add_argument("--in-metrics", type=str, default="data/model_outputs/metrics.json")
    parser.add_argument("--out-dir", type=str, default="data/model_outputs/figures")
    args = parser.parse_args()

    in_csv = Path(args.in_csv)
    in_metrics = Path(args.in_metrics)
    out_dir = Path(args.out_dir)

    df = pd.read_csv(in_csv)
    df = df.dropna(subset=["label", "gaze_uncertainty"]).copy()
    df["label"] = pd.to_numeric(df["label"], errors="coerce")
    df["gaze_uncertainty"] = pd.to_numeric(df["gaze_uncertainty"], errors="coerce")
    df = df.dropna(subset=["label", "gaze_uncertainty"]).copy()

    # Ensure no duplicate keys; the training script now de-dupes, but keep this robust.
    if {"session_id", "trial_id"}.issubset(df.columns):
        df = df.groupby(["session_id", "trial_id"], as_index=False).agg({
            **{c: "first" for c in df.columns if c not in {"gaze_uncertainty"}},
            "gaze_uncertainty": "mean",
        })

    metrics = _maybe_read_json(in_metrics)
    title_suffix = ""
    if metrics.get("overall", {}).get("n"):
        title_suffix = f" (n={int(metrics['overall']['n'])})"

    _style()
    plot_roc_pr(df, out_dir, title_suffix=title_suffix)
    plot_uncertainty_distributions(df, out_dir)
    plot_uncertainty_vs_confidence(df, out_dir)
    plot_session_variability(df, out_dir)

    print(f"Wrote figures to: {out_dir}")


if __name__ == "__main__":
    main()
