"""Discrimination, calibration, confidence intervals, and subgroup evaluation."""

from collections.abc import Callable
from dataclasses import dataclass

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class MetricCI:
    """Point estimate paired with bootstrap 95% confidence interval."""

    estimate: float
    ci_low: float
    ci_high: float


@dataclass(frozen=True)
class CalibrationBin:
    """Single calibration reliability bin."""

    bin_index: int
    lower: float
    upper: float
    count: int
    mean_predicted: float
    observed_rate: float


@dataclass(frozen=True)
class SubgroupReport:
    """Evaluation summary for a sex or age-band subgroup."""

    subgroup: str
    count: int
    positive_count: int
    brier: float | None
    ece: float | None
    roc_auc: MetricCI | None
    note: str


def roc_auc_score(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    """Compute ROC-AUC using average ranks (Mann-Whitney U equivalence)."""
    pos = y_true == 1
    neg = y_true == 0
    n_pos = int(np.sum(pos))
    n_neg = int(np.sum(neg))
    if n_pos == 0 or n_neg == 0:
        raise ValueError("ROC-AUC requires at least one positive and one negative outcome.")

    order = np.argsort(y_prob, kind="mergesort")
    sorted_probs = y_prob[order]
    ranks = np.empty(len(y_prob), dtype=float)
    i = 0
    n = len(sorted_probs)
    while i < n:
        j = i + 1
        while j < n and sorted_probs[j] == sorted_probs[i]:
            j += 1
        avg_rank = 0.5 * (i + j - 1) + 1.0
        ranks[order[i:j]] = avg_rank
        i = j

    pos_rank_sum = float(np.sum(ranks[pos]))
    u_stat = pos_rank_sum - (n_pos * (n_pos + 1)) / 2.0
    return u_stat / (n_pos * n_neg)


def brier_score(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    """Compute Brier score (mean squared error of predicted probabilities)."""
    return float(np.mean((y_prob - y_true) ** 2))


def calibration_bins(
    y_true: np.ndarray,
    y_prob: np.ndarray,
    n_bins: int = 10,
) -> list[CalibrationBin]:
    """Compute fixed-width calibration reliability bins over [0, 1]."""
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    bins: list[CalibrationBin] = []
    for idx in range(n_bins):
        low = float(edges[idx])
        high = float(edges[idx + 1])
        mask = (y_prob >= low) & (y_prob <= high if idx == n_bins - 1 else y_prob < high)
        count = int(np.sum(mask))
        if count == 0:
            bins.append(CalibrationBin(idx, low, high, 0, 0.0, 0.0))
        else:
            bins.append(
                CalibrationBin(
                    idx,
                    low,
                    high,
                    count,
                    float(np.mean(y_prob[mask])),
                    float(np.mean(y_true[mask])),
                )
            )
    return bins


def expected_calibration_error(
    y_true: np.ndarray,
    y_prob: np.ndarray,
    n_bins: int = 10,
) -> float:
    """Compute Expected Calibration Error (ECE) weighted by bin count."""
    n = len(y_true)
    if n == 0:
        raise ValueError("Cannot compute ECE on empty arrays.")
    bins = calibration_bins(y_true, y_prob, n_bins=n_bins)
    return float(
        sum((b.count / n) * abs(b.mean_predicted - b.observed_rate) for b in bins if b.count > 0)
    )


def bootstrap_ci(
    y_true: np.ndarray,
    y_prob: np.ndarray,
    metric_fn: Callable[[np.ndarray, np.ndarray], float],
    n_boot: int = 200,
    seed: int = 42,
) -> MetricCI:
    """Compute non-parametric bootstrap 95% CI for a probability metric."""
    estimate = metric_fn(y_true, y_prob)
    rng = np.random.default_rng(seed)
    n = len(y_true)
    samples: list[float] = []
    for _ in range(n_boot):
        idx = rng.integers(0, n, size=n)
        try:
            samples.append(metric_fn(y_true[idx], y_prob[idx]))
        except ValueError:
            continue
    if len(samples) < 10:
        return MetricCI(estimate=estimate, ci_low=estimate, ci_high=estimate)
    low, high = np.percentile(samples, [2.5, 97.5])
    return MetricCI(estimate=estimate, ci_low=float(low), ci_high=float(high))


def evaluate_subgroups(
    df: pd.DataFrame,
    y_true_col: str,
    y_prob_col: str,
    sex_col: str = "sex",
    age_col: str = "age",
) -> list[SubgroupReport]:
    """Report discrimination and calibration across sex and age bands."""
    reports: list[SubgroupReport] = []

    def _summarize(name: str, sub: pd.DataFrame) -> SubgroupReport:
        count = len(sub)
        if count == 0:
            return SubgroupReport(name, 0, 0, None, None, None, "Not covered in evaluation set")
        yt = sub[y_true_col].to_numpy(dtype=float)
        yp = sub[y_prob_col].to_numpy(dtype=float)
        pos_count = int(np.sum(yt == 1))
        brier = brier_score(yt, yp)
        ece = expected_calibration_error(yt, yp)
        if pos_count == 0 or pos_count == count:
            return SubgroupReport(
                name,
                count,
                pos_count,
                brier,
                ece,
                None,
                "Single outcome class; ROC-AUC undefined",
            )
        auc_ci = bootstrap_ci(yt, yp, roc_auc_score, n_boot=100)
        return SubgroupReport(name, count, pos_count, brier, ece, auc_ci, "OK")

    for sex_val in ("female", "male"):
        reports.append(_summarize(f"sex:{sex_val}", df[df[sex_col] == sex_val]))

    age_bands = (
        ("age:30-49", 30.0, 50.0),
        ("age:50-64", 50.0, 65.0),
        ("age:65-79", 65.0, 80.0),
    )
    for label, low, high in age_bands:
        mask = (df[age_col] >= low) & (df[age_col] < high)
        reports.append(_summarize(label, df[mask]))

    return reports


def passes_quality_gate(
    auc: float,
    ece: float,
    *,
    min_auc: float = 0.70,
    max_ece: float = 0.10,
    previous_auc: float | None = None,
    max_regression: float = 0.01,
) -> bool:
    """Verify minimum discrimination/calibration floors and no regression vs previous model."""
    if auc < min_auc or ece > max_ece:
        return False
    return not (previous_auc is not None and auc < previous_auc - max_regression)
