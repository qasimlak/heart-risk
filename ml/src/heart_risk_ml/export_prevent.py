"""Versioned JSON model exporter and model card generator for PREVENT."""

import hashlib
import json
from pathlib import Path
from typing import Any

from heart_risk_ml.prevent_coefficients import (
    RAW_BASE_10YR,
    RAW_BASE_30YR,
    TERMS_10YR,
    TERMS_30YR,
)


def _normalize_for_js_json(value: Any) -> Any:
    """Normalize exact integer floats to int so JSON matches JS JSON.stringify."""
    if isinstance(value, bool):
        return value
    if isinstance(value, float):
        if value.is_integer():
            return int(value)
        return value
    if isinstance(value, list):
        return [_normalize_for_js_json(v) for v in value]
    if isinstance(value, tuple):
        return [_normalize_for_js_json(v) for v in value]
    if isinstance(value, dict):
        return {k: _normalize_for_js_json(v) for k, v in value.items()}
    return value


def canonicalize_json(value: Any) -> str:
    """Serialize JSON canonically with sorted keys and compact separators."""
    normalized = _normalize_for_js_json(value)
    return json.dumps(normalized, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def sha256_hex(data: bytes) -> str:
    """Compute lowercase SHA-256 hex digest of bytes."""
    return hashlib.sha256(data).hexdigest()


def _zip_terms(terms: tuple[str, ...], values: tuple[float, ...]) -> dict[str, int | float]:
    if len(terms) != len(values):
        raise ValueError(f"Expected {len(terms)} terms, got {len(values)}")
    return {
        term: (int(val) if isinstance(val, float) and val.is_integer() else val)
        for term, val in zip(terms, values, strict=True)
    }


def build_prevent_model_package() -> dict[str, Any]:
    """Build and sign the Version 1 AHA PREVENT base model package dict."""
    payload: dict[str, Any] = {
        "schemaVersion": "1.0.0",
        "modelId": "aha-prevent-base",
        "modelVersion": "1.0.0",
        "publishedDate": "2024-02-06",
        "lastReviewedDate": "2026-11-30",
        "source": {
            "citation": (
                "Khan SS, Matsushita K, Sang Y, et al. Development and Validation of the "
                "American Heart Association's PREVENT Equations. Circulation. 2024;149(6):430-449."
            ),
            "doi": "10.1161/CIRCULATIONAHA.123.067626",
            "referenceImplementation": "preventr 0.12.2",
            "licence": "MIT",
        },
        "eligibility": {
            "minAge": 30,
            "maxAge10Yr": 79,
            "maxAge30Yr": 59,
            "excludesExistingCvd": True,
            "bounds": {
                "systolicBpMmHg": {"min": 90, "max": 180},
                "totalCholesterolMgDl": {"min": 130, "max": 320},
                "hdlCholesterolMgDl": {"min": 20, "max": 100},
                "bmi": {"min": 18.5, "max": 39.9},
                "egfrMlMin": {"min": 15, "max": 140},
            },
        },
        "centering": {
            "ageCenter": 55,
            "ageScale": 10,
            "nonHdlMmolCenter": 3.5,
            "hdlMmolCenter": 1.3,
            "hdlMmolScale": 0.3,
            "sbpKnot": 110,
            "sbpCenter": 130,
            "sbpScale": 20,
            "bmiKnot": 30,
            "bmiCenter": 25,
            "bmiScale": 5,
            "egfrKnot": 60,
            "egfrCenter": 90,
            "egfrScale": -15,
            "cholMgDlToMmol": 0.02586,
        },
        "equations": {
            "10yr": {
                "female": {
                    "total_cvd": _zip_terms(TERMS_10YR, RAW_BASE_10YR["female_total_cvd"]),
                    "ascvd": _zip_terms(TERMS_10YR, RAW_BASE_10YR["female_ascvd"]),
                    "hf": _zip_terms(TERMS_10YR, RAW_BASE_10YR["female_heart_failure"]),
                },
                "male": {
                    "total_cvd": _zip_terms(TERMS_10YR, RAW_BASE_10YR["male_total_cvd"]),
                    "ascvd": _zip_terms(TERMS_10YR, RAW_BASE_10YR["male_ascvd"]),
                    "hf": _zip_terms(TERMS_10YR, RAW_BASE_10YR["male_heart_failure"]),
                },
            },
            "30yr": {
                "female": {
                    "total_cvd": _zip_terms(TERMS_30YR, RAW_BASE_30YR["female_total_cvd"]),
                    "ascvd": _zip_terms(TERMS_30YR, RAW_BASE_30YR["female_ascvd"]),
                    "hf": _zip_terms(TERMS_30YR, RAW_BASE_30YR["female_heart_failure"]),
                },
                "male": {
                    "total_cvd": _zip_terms(TERMS_30YR, RAW_BASE_30YR["male_total_cvd"]),
                    "ascvd": _zip_terms(TERMS_30YR, RAW_BASE_30YR["male_ascvd"]),
                    "hf": _zip_terms(TERMS_30YR, RAW_BASE_30YR["male_heart_failure"]),
                },
            },
        },
    }

    payload_digest = sha256_hex(canonicalize_json(payload).encode("utf-8"))
    return {
        **payload,
        "checksum": {
            "algorithm": "sha256",
            "digest": payload_digest,
        },
    }


def render_model_card(pkg: dict[str, Any], file_sha256: str) -> str:
    """Render a plain-language markdown model card for the exported JSON package."""
    return (
        "# Model Card — AHA PREVENT Base Equations (`v1.0.0`)\n\n"
        f"- **Model ID:** `{pkg['modelId']}`\n"
        f"- **Model Version:** `{pkg['modelVersion']}`\n"
        f"- **Published Date:** `{pkg['publishedDate']}`\n"
        f"- **Last Reviewed:** `{pkg['lastReviewedDate']}`\n"
        f"- **Canonical Payload SHA-256:** `{pkg['checksum']['digest']}`\n"
        f"- **Package File SHA-256:** `{file_sha256}`\n"
        f"- **Reference Implementation:** `{pkg['source']['referenceImplementation']}` "
        f"({pkg['source']['licence']})\n\n"
        "## Intended Use\n\n"
        "Educational estimation of 10-year and 30-year cardiovascular risk "
        "(Total CVD, ASCVD, and Heart Failure) for adults without known existing "
        "cardiovascular disease using routine check-up measurements. "
        "Outputs are estimates only and are not a medical diagnosis.\n\n"
        "## Eligibility and Valid Bounds\n\n"
        "- **Age:** 30–79 years (10-year horizon); 30–59 years (30-year horizon)\n"
        "- **Exclusions:** Existing cardiovascular disease "
        "(`hasExistingCvd = true` -> not applicable)\n"
        "- **Systolic Blood Pressure:** 90–180 mmHg\n"
        "- **Total Cholesterol:** 130–320 mg/dL (3.36–8.28 mmol/L)\n"
        "- **HDL Cholesterol:** 20–100 mg/dL (0.52–2.59 mmol/L)\n"
        "- **BMI:** 18.5–39.9 kg/m2\n"
        "- **eGFR:** 15–140 mL/min/1.73m2\n\n"
        "## Limitations\n\n"
        "- Base equations do not incorporate optional biomarkers (HbA1c, UACR) or SDI.\n"
        "- Equations reflect pooled US cohort derivations and require clinical judgement "
        "when applied outside validated ranges.\n"
        "- Format is plain JSON with SHA-256 integrity verification; no pickle files are used.\n\n"
        "## Citation\n\n"
        f"{pkg['source']['citation']} DOI: `{pkg['source']['doi']}`.\n"
    )


def export_prevent_package(output_dir: Path) -> tuple[Path, Path, Path]:
    """Export JSON package, .sha256 file, and model card into output_dir."""
    output_dir.mkdir(parents=True, exist_ok=True)
    pkg = build_prevent_model_package()

    json_filename = "prevent-base-v1.0.0.json"
    json_path = output_dir / json_filename
    sha_path = output_dir / "prevent-base-v1.0.0.sha256"
    card_path = output_dir / "prevent-base-v1.0.0.model-card.md"

    json_text = json.dumps(pkg, indent=2, ensure_ascii=False) + "\n"
    json_bytes = json_text.encode("utf-8")
    file_digest = sha256_hex(json_bytes)

    json_path.write_bytes(json_bytes)
    sha_path.write_text(f"{file_digest}  {json_filename}\n", encoding="utf-8", newline="\n")
    card_path.write_text(render_model_card(pkg, file_digest), encoding="utf-8", newline="\n")
    return json_path, sha_path, card_path


if __name__ == "__main__":
    default_dir = Path(__file__).resolve().parents[2] / "models"
    j_path, s_path, c_path = export_prevent_package(default_dir)
    print(f"Exported: {j_path}, {s_path}, {c_path}")
