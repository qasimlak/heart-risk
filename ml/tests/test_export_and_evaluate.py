"""Tests for JSON model export, SHA-256 checksums, and evaluation metrics."""

import json
from pathlib import Path

import numpy as np
import pandas as pd

from heart_risk_ml import (
    bootstrap_ci,
    brier_score,
    canonicalize_json,
    evaluate_subgroups,
    expected_calibration_error,
    export_prevent_package,
    passes_quality_gate,
    roc_auc_score,
    sha256_hex,
)


def test_export_prevent_package_writes_json_sha256_and_card(tmp_path: Path) -> None:
    json_path, sha_path, card_path = export_prevent_package(tmp_path)

    assert json_path.exists()
    assert sha_path.exists()
    assert card_path.exists()
    assert not list(tmp_path.glob("*.pkl"))

    raw_bytes = json_path.read_bytes()
    actual_file_sha = sha256_hex(raw_bytes)
    recorded_sha = sha_path.read_text(encoding="utf-8").split()[0]
    assert recorded_sha == actual_file_sha

    pkg = json.loads(raw_bytes.decode("utf-8"))
    checksum_block = pkg.pop("checksum")
    assert checksum_block["algorithm"] == "sha256"
    expected_payload_digest = sha256_hex(canonicalize_json(pkg).encode("utf-8"))
    assert checksum_block["digest"] == expected_payload_digest

    card_text = card_path.read_text(encoding="utf-8")
    assert actual_file_sha in card_text
    assert "not a medical diagnosis" in card_text.lower()


def test_evaluation_calibration_subgroups_and_quality_gate() -> None:
    y_true = np.array([0, 0, 0, 0, 1, 1, 1, 1], dtype=float)
    y_prob = np.array([0.05, 0.10, 0.15, 0.20, 0.80, 0.85, 0.90, 0.95], dtype=float)

    auc = roc_auc_score(y_true, y_prob)
    assert auc == 1.0
    assert brier_score(y_true, y_prob) < 0.03
    assert expected_calibration_error(y_true, y_prob, n_bins=5) < 0.15

    ci = bootstrap_ci(y_true, y_prob, roc_auc_score, n_boot=50, seed=7)
    assert ci.ci_low <= ci.estimate <= ci.ci_high

    df = pd.DataFrame(
        {
            "sex": ["female", "male", "female", "male", "female", "male", "female", "male"],
            "age": [35.0, 42.0, 54.0, 61.0, 38.0, 48.0, 58.0, 63.0],
            "target": y_true,
            "prob": y_prob,
        }
    )
    subgroups = evaluate_subgroups(df, "target", "prob")
    names = {s.subgroup: s for s in subgroups}
    assert names["sex:female"].count == 4
    assert names["age:65-79"].count == 0
    assert "Not covered" in names["age:65-79"].note

    assert passes_quality_gate(auc=0.82, ece=0.04, previous_auc=0.82)
    assert not passes_quality_gate(auc=0.79, ece=0.04, previous_auc=0.82)
