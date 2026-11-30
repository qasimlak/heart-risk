"""Deduplication and leakage-free patient-level dataset splitting."""

from collections.abc import Sequence
from dataclasses import dataclass

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class DatasetSplit:
    """Container holding strictly disjoint train, validation, and test splits."""

    train: pd.DataFrame
    val: pd.DataFrame
    test: pd.DataFrame


def deduplicate_records(
    df: pd.DataFrame,
    feature_columns: Sequence[str],
) -> pd.DataFrame:
    """Drop exact row duplicates and identical feature vectors before splitting.

    Prevents inflated evaluation accuracy caused by duplicate patient records
    appearing across both training and test partitions (REQ-018).
    """
    missing = [col for col in feature_columns if col not in df.columns]
    if missing:
        raise ValueError(f"Missing feature columns for deduplication: {missing}")

    deduped = df.drop_duplicates(keep="first")
    deduped = deduped.drop_duplicates(subset=list(feature_columns), keep="first")
    return deduped.reset_index(drop=True)


def patient_level_split(
    df: pd.DataFrame,
    patient_id_col: str,
    label_col: str,
    test_fraction: float = 0.2,
    val_fraction: float = 0.1,
    seed: int = 42,
) -> DatasetSplit:
    """Split records strictly by patient_id so no patient appears in multiple splits (REQ-019)."""
    if patient_id_col not in df.columns or label_col not in df.columns:
        raise ValueError(f"Columns {patient_id_col!r} and {label_col!r} must exist in DataFrame.")
    if not (0.0 < test_fraction < 1.0):
        raise ValueError("test_fraction must be between 0 and 1.")
    if not (0.0 <= val_fraction < 1.0) or (test_fraction + val_fraction >= 1.0):
        raise ValueError("val_fraction must be >= 0 and test_fraction + val_fraction < 1.")

    patient_labels = df.groupby(patient_id_col, sort=True)[label_col].max()
    unique_patients = patient_labels.index.to_numpy()
    if len(unique_patients) < 3:
        raise ValueError("At least 3 unique patients are required for train/val/test splitting.")

    rng = np.random.default_rng(seed)
    pos_patients = unique_patients[patient_labels.to_numpy() == 1].copy()
    neg_patients = unique_patients[patient_labels.to_numpy() == 0].copy()
    rng.shuffle(pos_patients)
    rng.shuffle(neg_patients)

    def _allocate(group: np.ndarray) -> tuple[list[str], list[str], list[str]]:
        n = len(group)
        if n == 0:
            return [], [], []
        n_test = round(n * test_fraction)
        n_val = round(n * val_fraction)
        if n >= 3 and n_test == 0 and test_fraction > 0:
            n_test = 1
        if n >= 4 and n_val == 0 and val_fraction > 0:
            n_val = 1
        while n_test + n_val >= n and (n_test > 0 or n_val > 0):
            if n_val > 0:
                n_val -= 1
            else:
                n_test -= 1
        test_ids = [str(x) for x in group[:n_test]]
        val_ids = [str(x) for x in group[n_test : n_test + n_val]]
        train_ids = [str(x) for x in group[n_test + n_val :]]
        return train_ids, val_ids, test_ids

    pos_tr, pos_va, pos_te = _allocate(pos_patients)
    neg_tr, neg_va, neg_te = _allocate(neg_patients)

    train_ids = set(pos_tr + neg_tr)
    val_ids = set(pos_va + neg_va)
    test_ids = set(pos_te + neg_te)

    # Fallback when small sample left test or train empty due to class sparsity
    if not test_ids or not train_ids:
        all_ids = [str(x) for x in unique_patients]
        rng.shuffle(all_ids)
        n = len(all_ids)
        n_test = max(1, round(n * test_fraction))
        n_val = max(0, min(n - n_test - 1, round(n * val_fraction)))
        test_ids = set(all_ids[:n_test])
        val_ids = set(all_ids[n_test : n_test + n_val])
        train_ids = set(all_ids[n_test + n_val :])

    assert train_ids.isdisjoint(val_ids)
    assert train_ids.isdisjoint(test_ids)
    assert val_ids.isdisjoint(test_ids)

    id_series = df[patient_id_col].astype(str)
    return DatasetSplit(
        train=df[id_series.isin(train_ids)].reset_index(drop=True),
        val=df[id_series.isin(val_ids)].reset_index(drop=True),
        test=df[id_series.isin(test_ids)].reset_index(drop=True),
    )
