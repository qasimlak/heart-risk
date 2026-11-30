"""Patient-level train/val/test split and leakage prevention tests (REQ-019)."""

import pandas as pd
from hypothesis import given
from hypothesis import strategies as st

from heart_risk_ml import deduplicate_records, patient_level_split


def test_patient_level_split_has_zero_patient_overlap() -> None:
    rows = []
    for pid in range(30):
        target = 1 if pid % 3 == 0 else 0
        for visit in range(2):
            rows.append(
                {
                    "patient_id": f"patient_{pid}",
                    "age": 40.0 + pid + visit * 0.1,
                    "sbp": 115.0 + (pid % 25),
                    "target": target,
                }
            )
    df = pd.DataFrame(rows)
    split = patient_level_split(df, "patient_id", "target", test_fraction=0.2, val_fraction=0.1)

    train_ids = set(split.train["patient_id"])
    val_ids = set(split.val["patient_id"])
    test_ids = set(split.test["patient_id"])

    assert train_ids.isdisjoint(val_ids)
    assert train_ids.isdisjoint(test_ids)
    assert val_ids.isdisjoint(test_ids)
    assert len(split.train) + len(split.val) + len(split.test) == len(df)
    assert len(test_ids) > 0


def test_dedup_then_split_prevents_feature_leakage() -> None:
    rows = []
    for i in range(20):
        rows.append(
            {
                "patient_id": f"p_{i}",
                "age": 35.0 + i,
                "sbp": 120.0 + i,
                "target": i % 2,
            }
        )
    # Inject cross-patient duplicate features
    rows.append({"patient_id": "p_dup_a", "age": 35.0, "sbp": 120.0, "target": 0})
    rows.append({"patient_id": "p_dup_b", "age": 36.0, "sbp": 121.0, "target": 1})

    deduped = deduplicate_records(pd.DataFrame(rows), ("age", "sbp"))
    split = patient_level_split(
        deduped, "patient_id", "target", test_fraction=0.25, val_fraction=0.1
    )

    train_features = set(zip(split.train["age"], split.train["sbp"], strict=True))
    test_features = set(zip(split.test["age"], split.test["sbp"], strict=True))
    assert train_features.isdisjoint(test_features)


@given(
    n_patients=st.integers(min_value=6, max_value=40),
    seed=st.integers(min_value=0, max_value=1000),
)
def test_patient_split_property_disjoint_and_exhaustive(n_patients: int, seed: int) -> None:
    rows = [
        {
            "patient_id": f"pt_{i // 2}",
            "age": 35.0 + i,
            "target": (i // 2) % 2,
        }
        for i in range(n_patients * 2)
    ]
    df = pd.DataFrame(rows)
    split = patient_level_split(
        df, "patient_id", "target", test_fraction=0.2, val_fraction=0.1, seed=seed
    )

    tr = set(split.train["patient_id"])
    va = set(split.val["patient_id"])
    te = set(split.test["patient_id"])

    assert tr.isdisjoint(va)
    assert tr.isdisjoint(te)
    assert va.isdisjoint(te)
    assert len(split.train) + len(split.val) + len(split.test) == len(df)
