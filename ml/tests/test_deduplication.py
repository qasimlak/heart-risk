"""Data validation and deduplication tests (REQ-018)."""

import pandas as pd
import pandera.errors
import pytest
from hypothesis import given
from hypothesis import strategies as st

from heart_risk_ml import deduplicate_records, validate_clinical_dataframe

FEATURE_COLS = (
    "age",
    "sex",
    "sbp",
    "total_c",
    "hdl_c",
    "bmi",
    "egfr",
    "bp_tx",
    "statin",
    "dm",
    "smoking",
)


def _sample_rows() -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "patient_id": "p1",
                "age": 55.0,
                "sex": "female",
                "sbp": 130.0,
                "total_c": 200.0,
                "hdl_c": 50.0,
                "bmi": 25.0,
                "egfr": 90.0,
                "bp_tx": 0,
                "statin": 0,
                "dm": 0,
                "smoking": 0,
                "target": 0,
            },
            {
                "patient_id": "p2",
                "age": 62.0,
                "sex": "male",
                "sbp": 145.0,
                "total_c": 240.0,
                "hdl_c": 42.0,
                "bmi": 29.5,
                "egfr": 72.0,
                "bp_tx": 1,
                "statin": 1,
                "dm": 1,
                "smoking": 0,
                "target": 1,
            },
        ]
    )


def test_validation_rejects_out_of_range_and_invalid_cholesterol() -> None:
    df = _sample_rows()
    bad_age = df.copy()
    bad_age.loc[0, "age"] = 18.0
    with pytest.raises(pandera.errors.SchemaErrors):
        validate_clinical_dataframe(bad_age)

    bad_hdl = df.copy()
    bad_hdl.loc[0, "total_c"] = 140.0
    bad_hdl.loc[0, "hdl_c"] = 140.0
    with pytest.raises(pandera.errors.SchemaErrors):
        validate_clinical_dataframe(bad_hdl)


def test_deduplicate_removes_exact_and_feature_duplicates() -> None:
    df = _sample_rows()
    dup_exact = df.iloc[[0]].copy()
    dup_feature_diff_id = df.iloc[[1]].copy()
    dup_feature_diff_id["patient_id"] = "p2_copy"
    combined = pd.concat([df, dup_exact, dup_feature_diff_id], ignore_index=True)

    validated = validate_clinical_dataframe(combined)
    deduped = deduplicate_records(validated, FEATURE_COLS)
    assert len(deduped) == 2
    assert list(deduped["patient_id"]) == ["p1", "p2"]


@given(
    ages=st.lists(st.integers(min_value=30, max_value=79), min_size=1, max_size=40),
    sbps=st.lists(st.integers(min_value=90, max_value=180), min_size=1, max_size=40),
)
def test_deduplicate_property_idempotent_and_unique(ages: list[int], sbps: list[int]) -> None:
    n = min(len(ages), len(sbps))
    df = pd.DataFrame(
        {
            "patient_id": [f"id_{i}" for i in range(n)],
            "age": [float(a) for a in ages[:n]],
            "sbp": [float(s) for s in sbps[:n]],
        }
    )
    once = deduplicate_records(df, ("age", "sbp"))
    twice = deduplicate_records(once, ("age", "sbp"))
    assert len(once) <= len(df)
    assert len(twice) == len(once)
    assert not once.duplicated(subset=["age", "sbp"]).any()
