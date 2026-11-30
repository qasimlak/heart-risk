# Model Card — AHA PREVENT Base Equations (`v1.0.0`)

- **Model ID:** `aha-prevent-base`
- **Model Version:** `1.0.0`
- **Published Date:** `2024-02-06`
- **Last Reviewed:** `2026-11-30`
- **Canonical Payload SHA-256:** `5f63a9b65a71108df0a28df966e1576701a9530751663104415bda8b6732163f`
- **Package File SHA-256:** `148ab7b28bb5b317d13675e33e50590b1a3dfef1b620feb5255679e6ac3b29dd`
- **Reference Implementation:** `preventr 0.12.2` (MIT)

## Intended Use

Educational estimation of 10-year and 30-year cardiovascular risk (Total CVD, ASCVD, and Heart Failure) for adults without known existing cardiovascular disease using routine check-up measurements. Outputs are estimates only and are not a medical diagnosis.

## Eligibility and Valid Bounds

- **Age:** 30–79 years (10-year horizon); 30–59 years (30-year horizon)
- **Exclusions:** Existing cardiovascular disease (`hasExistingCvd = true` -> not applicable)
- **Systolic Blood Pressure:** 90–180 mmHg
- **Total Cholesterol:** 130–320 mg/dL (3.36–8.28 mmol/L)
- **HDL Cholesterol:** 20–100 mg/dL (0.52–2.59 mmol/L)
- **BMI:** 18.5–39.9 kg/m2
- **eGFR:** 15–140 mL/min/1.73m2

## Limitations

- Base equations do not incorporate optional biomarkers (HbA1c, UACR) or SDI.
- Equations reflect pooled US cohort derivations and require clinical judgement when applied outside validated ranges.
- Format is plain JSON with SHA-256 integrity verification; no pickle files are used.

## Citation

Khan SS, Matsushita K, Sang Y, et al. Development and Validation of the American Heart Association's PREVENT Equations. Circulation. 2024;149(6):430-449. DOI: `10.1161/CIRCULATIONAHA.123.067626`.
