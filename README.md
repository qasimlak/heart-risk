# heart-risk

A privacy-first cardiovascular risk estimator. The risk model runs entirely in
your browser — no health data is ever sent to a server.

> **This tool provides educational estimates only. It is not a diagnosis.**
> For chest pain, pressure or sudden breathlessness, call your local emergency
> number immediately. Do not use this tool.

---

## Status

[![CI](https://github.com/qasimlak/heart-risk/actions/workflows/ci.yml/badge.svg)](https://github.com/qasimlak/heart-risk/actions/workflows/ci.yml)
[![Security](https://github.com/qasimlak/heart-risk/actions/workflows/security.yml/badge.svg)](https://github.com/qasimlak/heart-risk/actions/workflows/security.yml)

> **Phase 0 — Foundation** in progress. No application code yet.

---

## How it works

Version 1 uses the **AHA PREVENT equations (Khan et al., 2023)**, derived and
validated on large pooled cohorts. Inputs are values a person can get from a
routine check-up.

The equation coefficients are taken from the primary paper. Results are tested
against the independent R package
[preventr](https://cran.r-project.org/web/packages/preventr/) (MIT licence).

The model is shipped as a versioned JSON file with a SHA-256 checksum that is
verified at build time. No `.pkl` files are used.

---

## Privacy

- All calculations happen on your device.
- No accounts, no server storage of health data.
- No third-party scripts, fonts or trackers.
- Opt-in local history stays in the browser and can be deleted at any time.

---

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

```bash
# Install dependencies
npm install

# Run all checks locally (same as CI)
npm run verify
```

Node and Python versions are pinned in `.nvmrc` and `.python-version`.

---

## Docs

| Document | Purpose |
|---|---|
| [docs/roadmap.md](docs/roadmap.md) | Planned phases and current status |
| [docs/test-plan.md](docs/test-plan.md) | Test scope, layers and exit criteria |
| [docs/traceability.md](docs/traceability.md) | Requirement IDs → tests |
| [docs/risk-register.md](docs/risk-register.md) | Risk register |
| [docs/release-checklist.md](docs/release-checklist.md) | Pre-release checklist |
| [ml/data/SOURCES.md](ml/data/SOURCES.md) | Dataset sources, licences and checksums |

---

## Licence

Code: [MIT](LICENSE).
Data licences and attributions: [ml/data/SOURCES.md](ml/data/SOURCES.md).
