# ml/data — Data sources

This file records every dataset and equation source used in this project.
Update it in the same pull request that adds or changes a data file.

## Format

Each entry records:

- **Source**: name and URL
- **Version / date retrieved**: ISO date
- **Licence**: SPDX identifier or plain description
- **Checksum**: SHA-256 of the downloaded file (if applicable)
- **Use**: what it is used for
- **Attribution**: required credit text (if any)

---

## Entries

### AHA PREVENT Equations (2024)

- **Source**: Khan SS, Matsushita K, Sang Y, et al. (2024). "Development and Validation of the American Heart Association's PREVENT Equations." *Circulation*, 149(6):430-449. DOI: `10.1161/CIRCULATIONAHA.123.067626`.
- **Independent reference implementation**: R package `preventr` `0.12.2` (MIT licence). <https://cran.r-project.org/web/packages/preventr/>
- **Version / date retrieved**: `preventr` `0.12.2` retrieved `2026-11-30`; exported `prevent-base-v1.0.0.json` (`aha-prevent-base` `1.0.0`).
- **Licence**: Open publication; `preventr` reference package is MIT.
- **Checksum**: `prevent-base-v1.0.0.json` file SHA-256 `148ab7b28bb5b317d13675e33e50590b1a3dfef1b620feb5255679e6ac3b29dd` (canonical payload SHA-256 `5f63a9b65a71108df0a28df966e1576701a9530751663104415bda8b6732163f`); parity reference fixture `tests/parity/fixtures/preventr-reference.json` SHA-256 `83d18ad58b1c53c4deb90b5035b4acca5cc196d0ed906a61e2424a35c80de519`.
- **Use**: Version 1 risk engine (10-year and 30-year base models for `total_cvd`, `ascvd`, and `hf`).
- **Attribution**: Cite the primary paper and note `preventr` verification in the Method page and model card (`ml/models/prevent-base-v1.0.0.model-card.md`).

---

### UCI Heart Disease Dataset

- **Source**: Janosi A et al. UCI Machine Learning Repository. <https://archive.ics.uci.edu/dataset/45/heart-disease>
- **Version / date retrieved**: To be completed before use.
- **Licence**: CC BY 4.0
- **Checksum**: To be completed on download.
- **Use**: Educational model (Phase 5) and ML pipeline tests only. Not for individual risk estimation.
- **Attribution**: "Janosi, Andras, Steinbrunn, William, Pfisterer, Matthias, and Detrano, Robert. (1988). Heart Disease. UCI Machine Learning Repository. <https://doi.org/10.24432/C52P4X>"

---

### Combined Heart Disease Dataset

- **Source**: IEEE DataPort. <https://ieee-dataport.org/open-access/heart-disease-dataset-comprehensive>
- **Version / date retrieved**: Not yet downloaded.
- **Licence**: CC BY 4.0
- **Checksum**: To be completed on download.
- **Use**: Optional additional rows for the educational model, only after deduplication against UCI data.
- **Notes**: One user comment reports 272 duplicate records — unverified. Deduplication step is mandatory.

---

*Do not add any dataset whose licence, source or terms are unclear. If in doubt, leave it out.*
