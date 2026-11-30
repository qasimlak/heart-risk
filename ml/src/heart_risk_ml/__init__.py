"""Core ML pipeline package for heart-risk."""

from heart_risk_ml.evaluate import (
    CalibrationBin,
    MetricCI,
    SubgroupReport,
    bootstrap_ci,
    brier_score,
    calibration_bins,
    evaluate_subgroups,
    expected_calibration_error,
    passes_quality_gate,
    roc_auc_score,
)
from heart_risk_ml.export_prevent import (
    build_prevent_model_package,
    canonicalize_json,
    export_prevent_package,
    sha256_hex,
)
from heart_risk_ml.split import DatasetSplit, deduplicate_records, patient_level_split
from heart_risk_ml.validation import CLINICAL_DATASET_SCHEMA, validate_clinical_dataframe

__version__ = "0.1.0"

__all__ = [
    "CLINICAL_DATASET_SCHEMA",
    "CalibrationBin",
    "DatasetSplit",
    "MetricCI",
    "SubgroupReport",
    "__version__",
    "bootstrap_ci",
    "brier_score",
    "build_prevent_model_package",
    "calibration_bins",
    "canonicalize_json",
    "deduplicate_records",
    "evaluate_subgroups",
    "expected_calibration_error",
    "export_prevent_package",
    "package_version",
    "passes_quality_gate",
    "patient_level_split",
    "roc_auc_score",
    "sha256_hex",
    "validate_clinical_dataframe",
]


def package_version() -> str:
    """Return the semantic version of the heart-risk ML pipeline package."""
    return __version__
