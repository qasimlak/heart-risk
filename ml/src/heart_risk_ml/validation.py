"""Pandera schema validation for clinical tabular datasets."""

import pandas as pd
import pandera.pandas as pa

CLINICAL_DATASET_SCHEMA = pa.DataFrameSchema(
    columns={
        "patient_id": pa.Column(str, nullable=False),
        "age": pa.Column(float, pa.Check.in_range(30.0, 79.0), nullable=False, coerce=True),
        "sex": pa.Column(str, pa.Check.isin(["female", "male"]), nullable=False),
        "sbp": pa.Column(float, pa.Check.in_range(90.0, 180.0), nullable=False, coerce=True),
        "total_c": pa.Column(float, pa.Check.in_range(130.0, 320.0), nullable=False, coerce=True),
        "hdl_c": pa.Column(float, pa.Check.in_range(20.0, 100.0), nullable=False, coerce=True),
        "bmi": pa.Column(float, pa.Check.in_range(18.5, 39.9), nullable=False, coerce=True),
        "egfr": pa.Column(float, pa.Check.in_range(15.0, 140.0), nullable=False, coerce=True),
        "bp_tx": pa.Column(int, pa.Check.isin([0, 1]), nullable=False, coerce=True),
        "statin": pa.Column(int, pa.Check.isin([0, 1]), nullable=False, coerce=True),
        "dm": pa.Column(int, pa.Check.isin([0, 1]), nullable=False, coerce=True),
        "smoking": pa.Column(int, pa.Check.isin([0, 1]), nullable=False, coerce=True),
        "target": pa.Column(int, pa.Check.isin([0, 1]), nullable=False, coerce=True),
    },
    checks=[
        pa.Check(
            lambda df: df["hdl_c"] < df["total_c"],
            error="HDL cholesterol must be strictly less than total cholesterol.",
        )
    ],
    strict=False,
)


def validate_clinical_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """Validate clinical dataset schema and domain bounds before deduplication/splitting."""
    if df.empty:
        raise ValueError("Clinical dataset cannot be empty.")
    validated: pd.DataFrame = CLINICAL_DATASET_SCHEMA.validate(df, lazy=True)
    return validated
