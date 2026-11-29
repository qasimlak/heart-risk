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

### AHA PREVENT Equations (2023)

- **Source**: Khan SS et al. (2023). "Predicting 10-Year Cardiovascular Risk Using PREVENT Equations." *Circulation*. DOI to be confirmed from the primary paper.
- **Independent reference implementation**: R package `preventr` v1.0.0 (MIT licence). <https://cran.r-project.org/web/packages/preventr/>
- **Version / date retrieved**: To be completed in Phase 1.
- **Licence**: Open publication. `preventr` package is MIT.
- **Checksum**: N/A (equations, not a file).
- **Use**: Version 1 risk engine. Coefficients taken from the primary paper.
- **Attribution**: Cite the primary paper in the Method page and model card.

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
