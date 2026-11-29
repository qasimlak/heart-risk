# heart-risk Product Specification

Last updated: 2026-11-30.

---

## 1. Decision and Scope

Build `heart-risk` as a **privacy-first cardiovascular risk estimator whose model runs in the user's browser**, with a complete test suite that is part of the product.

Do not release a conventional UCI-based tutorial demo as a public tool. That style of demo has four problems:

1. **It asks for inputs the public does not have.** The UCI Heart Disease data records clinical test results such as exercise ST depression (`oldpeak`), ST slope, vessels coloured by fluoroscopy (`ca`), and a thalassemia test (`thal`). A person at home cannot fill those in, because the data describes patients who were already being investigated ([UCI Heart Disease page](https://archive.ics.uci.edu/dataset/45/heart-disease)).
2. **The data is small and old.** The processed UCI file has 303 patients donated in 1988, and only the Cleveland subset has been used by machine-learning researchers. Copies on other sites differ in size (for example, 1,190 rows in a [combined dataset](https://ieee-dataport.org/open-access/heart-disease-dataset-comprehensive)), and one user comment reports 272 duplicate records. That claim is unverified, so the ML pipeline must deduplicate before splitting so duplicates cannot split across training and test sets and inflate accuracy.
3. **The result wording reads as a diagnosis.** Phrases like "High Risk of Heart Disease" with "personalised suggestions" are not safe wording for a public tool.
4. **Loading a `.pkl` file runs code.** Python's `pickle` format can execute arbitrary code if a file is ever swapped. Ship every model as plain JSON data paired with a SHA-256 checksum.

### Core Engine Choice

Ship one risk engine behind a stable interface:

- **Version 1 engine:** The **AHA PREVENT equations (Khan et al., 2023)**, derived and validated on large pooled cohorts using inputs a person can obtain from a routine check-up (see [ADR 0002](decisions/0002-prevent-equations.md)).
- **Primary source and reference oracle:** Input list, valid age range, exclusions, and coefficients must be taken from the primary paper, never from memory. The open-source R package [preventr](https://cran.r-project.org/web/packages/preventr/) (MIT licence) implements the same equations and serves as the independent reference implementation for parity testing.
- **Later engine (Phase 5):** A model trained on open clinical data (such as UCI) ships as a second engine behind the same interface, clearly labelled as an educational model.

### Regulatory and Domain Cautions

- Software that estimates an individual's medical risk can count as **medical device software** in some regions. Keep wording strictly educational and obtain qualified clinical and regulatory review before any public launch.
- A health tool hosted on a finance domain can confuse visitors. Host on a **separate subdomain** to keep cookies, security rules, and trust signals distinct.

---

## 2. Data and Model Rules

Ship a published risk equation as the main engine, and use open datasets only where their licence, size, and inputs fit.

| Source | What it is | Size and licence | Fit for a public tool | Use in project |
|---|---|---|---|---|
| **AHA PREVENT equations (2023)** | Published risk equations from large pooled cohorts | Open publication; [preventr](https://cran.r-project.org/web/packages/preventr/) R package is MIT licensed | Best fit: inputs come from a routine check-up | Version 1 engine; take coefficients from primary paper and test against `preventr` |
| **[UCI Heart Disease](https://archive.ics.uci.edu/dataset/45/heart-disease)** | Patients tested for coronary disease at four hospitals | 303 patients in processed file; CC BY 4.0 | Weak: requires clinical test results the public does not have | Phase 5 educational model, model lab page, and ML pipeline tests |
| **[Combined heart disease set](https://ieee-dataport.org/open-access/heart-disease-dataset-comprehensive)** | Five hospital datasets merged | 1,190 rows, 11 features; CC BY 4.0 | Same limits as UCI; reported duplicates require verification | Optional extra rows for Phase 5 only after deduplicating |
| **BRFSS survey (Kaggle copy, 2015)** | Self-reported health survey with heart disease or heart attack label | 253,680 rows; no licence stated on Kaggle page | Cross-sectional and self-reported; shows association, not future risk | Not for individual risk; if ever used, take original files from the CDC |
| **[Framingham teaching subset](https://biolincc.nhlbi.nih.gov/media/teachingstudies/FHS_Teaching_Longitudinal_Data_Documentation_2021a.pdf)** | De-identified extract of a longitudinal cohort study | 4,434 participants; documentation prohibits publication and states no licence | Good inputs, unclear terms | Do not ship |

### Mandatory Rules for Every Dataset or Equation

- Record source, version, licence, retrieval date, and SHA-256 checksum in [`ml/data/SOURCES.md`](../ml/data/SOURCES.md).
- Do not scrape. Download only from official sources and respect every licence, including attribution.
- Remove duplicate rows before splitting, split by patient, and keep a hold-out test set that is never used for tuning.
- Report evaluation metrics with confidence intervals, broken down by sex and age band. Explicitly state what is not covered.
- Check calibration, not just discrimination/accuracy (an estimate of 20% should occur roughly one time in five).
- Export each model as a versioned JSON package with a model card and a SHA-256 checksum (see [ADR 0003](decisions/0003-json-model-no-pickle.md)).
- For published equations, generate reference results with an independent implementation (`preventr`) and verify the TypeScript engine matches within the agreed tolerance.

---

## 3. Architecture

A Python pipeline transforms checked data or published equation definitions into a versioned JSON model package. The web app loads that package and executes the risk engine solely on the user's device, with an automated gate verifying each stage.

```text
[Source data / Paper] -> [Python pipeline] -> [Versioned JSON package + SHA-256]
         |                       |                            |
  [Data validation]     [Model quality gate]     [Browser risk engine (TypeScript)]
                                                              |
                                                      [Web app (Next.js)]
                                                              |
                                                [Release gate: all 5 checks pass]
```

The build and delivery path runs left-to-right and top-to-bottom; release is permitted only when all five verification gates pass.

---

## 4. Features

Version 1 focuses on a small, well-tested feature set. Everything else waits for Phase 5 or stays permanently out of scope.

### Version 1 Features

- **Guided assessment** in three short steps: about you, health numbers, and lifestyle/history. Each field provides inline plain-language help, valid range validation, and unit toggles (`mg/dL` and `mmol/L`, `mmHg`, `kg` and `lb`, `cm` and `ft`).
- **Result page** presenting the estimated risk as a clear number alongside a 100-person icon array and a short ranked list of factors that influenced the estimate.
- **Eligibility and limits:** When a person is outside the equation's valid age range or has existing cardiovascular disease, display "not applicable" instead of a numeric estimate.
- **What to discuss with a clinician:** A short, general list of discussion prompts with links to reputable health sources.
- **Printable summary** generated in the browser, containing the date, inputs, model version, and disclaimers.
- **Method page** documenting sources, formulas, validation metrics, limitations, and changelog.
- **Legal and policy pages:** Privacy, Accessibility, and Terms and disclaimer.
- **Light and dark themes** and **offline support** after the first visit.

### Planned for Phase 5 (Later)

- Opt-in history saved in the browser only, with a visible one-click delete control.
- Additional languages (built with internationalisation structure from day one).
- An embeddable version for external sites, restricted via a CSP `frame-ancestors` parent domain allow-list.
- A second educational engine trained on open data, paired with a model lab page detailing its metrics and limitations.

### Deliberately Left Out

- User accounts, logins, or any server-side storage of health data.
- AI chat "doctor" features or personalised treatment, medication, or diet advice.
- "What if I change this" interactive sliders (they imply causal effects that observational risk equations do not support).
- Social sharing widgets, advertising, third-party trackers, or third-party scripts.

---

## 5. Security, Privacy, and Medical Safety

The primary privacy control is architectural: **never receive health data**. Calculation happens strictly inside the user's browser.

### Privacy Requirements

- All risk calculations run client-side on the user's device. Automated network assertions must prove that no network request carries any health input value.
- No accounts and no database of health data.
- No third-party scripts, external fonts, or trackers. Analytics remain disabled (or strictly cookieless page-view counts with zero input data).
- Any future opt-in history remains in browser storage with a visible delete button.

### Application Security Requirements

- Strict Content Security Policy (CSP) with no inline scripts, plus `Strict-Transport-Security` (HSTS), `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, and a `Permissions-Policy` denying camera, microphone, and location. Any future embed uses a `frame-ancestors` allow-list.
- Validate all user inputs and loaded model JSON files at runtime with a strict schema (such as `zod`), rejecting out-of-range values. Never use `dangerouslySetInnerHTML`.
- Ship model files strictly as plain JSON with a SHA-256 checksum verified at build time. No `.pkl` files anywhere.
- Lock and pin dependencies for both Node and Python. Run dependency audits (`npm audit`, `pip-audit`), CodeQL, and secret scanning (`gitleaks`) in CI with Dependabot updates enabled.
- Protect `main` with pull-request requirements, linear history, conversation resolution, and required status checks.

### Medical Safety Requirements

- **Safe wording:** Always use "estimate" and "not a diagnosis". Never write "you have" or "you do not have".
- **Emergency notice on every page:** *"For chest pain, pressure or sudden breathlessness, call the local emergency number now. Do not use this tool."*
- **Eligibility gate:** Enforce the exact age range and exclusion criteria stated in the primary paper.
- **No medical advice:** Provide no treatment, medication, or diet instructions; link to reputable sources instead.
- **Version everything:** Display the model version and last review date on every result and printed summary.
- **Clinical review:** Obtain a review of all wording and the Method page from a qualified clinician prior to any public launch.
- **Legal pages:** Maintain Terms and disclaimer, Privacy notice, and Accessibility statement pages.

---

## 6. Design and Performance Standards

The visual goal is **calm and trustworthy**, comparable to a clinical or regulated financial service: clear typography, generous spacing, one accent colour, and zero decorative drama. Design mobile-first at `360 px` width, then scale up.

### Design Principles

- **Calm palette:** Neutral surfaces with one accent colour. Reserve red exclusively for the emergency notice so risk numbers never look like alarms.
- **Self-hosted typography:** One self-hosted, open-licence variable sans-serif font with tabular numerals for all numeric readouts. Zero external font requests.
- **Tokenised scales:** A `4 px` / `8 px` spacing scale, type scale, and light/dark colour tokens defined in one shared location.
- **Accessibility:** Contrast meeting WCAG 2.2 AA or better in both themes, visible focus rings, and interactive targets of at least `44 px`.
- **Minimal motion:** No dials, gauges, or dramatic animations; motion stays minimal and disables under `prefers-reduced-motion`.

### Mobile-First Assessment UX

- One group of questions per screen with a sticky progress indicator and primary action button within thumb reach.
- Numeric keyboards via `inputmode`, inline units beside inputs, and inline error messages next to fields.
- Inline plain-language help (no hover-only tooltips).
- Zero horizontal scrolling at `360 px` in portrait and landscape, and resilient under increased browser text sizing.

### Required Pages

Home, Assessment, Result, Method, Privacy, Accessibility, Terms and disclaimer, and 404. Every page renders the emergency notice and displays the model version in the footer.

### Result Page Structure

1. Single-sentence risk estimate with time horizon (for example, *"about 8 in 100 people like you"*).
2. 100-person icon array.
3. Short ranked list of factors influencing the estimate.
4. "What this means" and "What to do next" in plain language without advice.
5. Print/save action, followed by model limits and a link to the Method page.

### Performance Budget

Measured on a mid-range phone profile, keeping main-route JavaScript small and enforced in CI:

| Metric | Budget |
|---|---|
| Largest Contentful Paint (LCP) | <= 2.5 s |
| Cumulative Layout Shift (CLS) | <= 0.1 |
| Interaction to Next Paint (INP) | <= 200 ms |

---

## 7. Repository Layout and Engineering Standards

```text
heart-risk/
├── apps/
│   └── web/                    # Next.js app, TypeScript strict
├── packages/
│   ├── risk-engine/            # pure TypeScript: load model, predict, explain, unit conversion
│   └── model-schema/           # shared schemas for inputs and model packages
├── ml/
│   ├── data/
│   │   └── SOURCES.md          # source, version, licence, date, checksum per dataset
│   ├── src/                    # load, validate, split, train, evaluate, export
│   ├── tests/
│   └── models/                 # exported model packages: JSON, model card, checksum
├── tests/
│   ├── unit/
│   ├── property/
│   ├── parity/
│   ├── e2e/
│   ├── a11y/
│   ├── visual/
│   ├── perf/
│   └── security/
├── docs/
│   ├── product-spec.md
│   ├── test-plan.md
│   ├── traceability.md
│   ├── risk-register.md
│   ├── release-checklist.md
│   ├── decisions/              # short decision records
│   └── bugs/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── security.yml
│       └── release.yml
├── CONTRIBUTING.md
├── SECURITY.md
├── CHANGELOG.md
└── LICENSE
```

### Engineering Standards

- **Single verification command (`npm run verify`):** Runs formatting, linting, type-checking, tests, and build locally and in CI.
- **Static tooling:** Strict TypeScript, ESLint, and Prettier for JavaScript/TypeScript; `ruff` and `mypy` for Python. Node and Python versions pinned via `.nvmrc` and `.python-version`.
- **Commits and versioning:** Conventional Commits and semantic versioning, with model versions tracked independently of app versions.
- **PR hygiene:** Pull request template checklist verifying tests, docs, safe wording, and zero network leakage.
- **Decision records:** Short ADRs in [`docs/decisions/`](decisions/0001-record-decisions.md).
- **Traceability:** Every requirement carries a `REQ-XXX` ID referenced across this spec, automated tests, and [`docs/traceability.md`](traceability.md).
- **Neutral authorship:** No personal names or author references in code, copy, documentation, or metadata.
- **Licensing:** MIT licence for code ([`LICENSE`](../LICENSE)); third-party dataset licences and attributions tracked in [`ml/data/SOURCES.md`](../ml/data/SOURCES.md).

---

## 8. Test Strategy and Quality Gates

Every quality layer is built alongside the code and gated in CI.

| Layer | Coverage scope | Tools | Gate |
|---|---|---|---|
| Static checks | Types, lint, formatting, workflow & markdown lint | `tsc`, ESLint, Prettier, `ruff`, `mypy`, `markdownlint`, `actionlint` | Must pass |
| Unit | Unit conversions, validators, equation terms, result formatting | Vitest, pytest | Coverage floor on risk engine (agreed in test plan) |
| Property-based | Invariants (`0 <= risk <= 1`, round-trip conversions, determinism) | `fast-check`, Hypothesis | Must pass |
| Mutation | Inject faults to confirm tests fail when logic breaks | Stryker (TS), `mutmut` (Python) | Mutation score floor on risk engine |
| Parity (differential) | TypeScript engine matches independent R `preventr` outputs across hundreds of cases | R `preventr` + Vitest | Must match within stated tolerance |
| Data validation | Schema, ranges, deduplication, patient-level split, zero leakage | `pandera` or Great Expectations, pytest | Must pass before training |
| Model quality | Discrimination, calibration, subgroup metrics, non-regression | pytest + generated report | Must pass before export |
| Component | Form fields, inline validation, result components | Testing Library | Must pass |
| End to end | Full 3-step assessment, error paths, unit toggle, not-applicable gate, print, offline | Playwright (Chromium, Firefox, WebKit; phone & desktop) | Smoke on PR, full run nightly |
| Accessibility | Automated scans on all pages, keyboard-only flows, manual screen reader pass | `axe-core` + Playwright, VoiceOver & NVDA checklist | Zero serious or critical issues |
| Visual regression | Key screens at `360`, `768`, `1440 px` (light & dark) | Playwright screenshots | Differences reviewed & approved |
| Performance | Speed and bundle-size budgets from Section 6 | Lighthouse CI | Must meet budgets |
| Security | Dependency audits, CodeQL, secrets, headers/CSP, zero-requests-with-inputs test | `npm audit`, `pip-audit`, CodeQL, `gitleaks`, Playwright | Must pass |
| Exploratory and manual | Charter sessions plus real iPhone and Android passes before release | Session notes in `docs/` | Release checklist signed off |

### Quality Visibility Artefacts

- [`docs/test-plan.md`](test-plan.md) — scope, risks, layers, environments, exit criteria, known gaps.
- [`docs/traceability.md`](traceability.md) — requirement IDs mapped to tests.
- [`docs/risk-register.md`](risk-register.md) — likelihood, impact, and controls per risk.
- [`docs/bugs/`](bugs/README.md) — defect reports with steps, evidence, root cause, regression test, and fix.
- [`docs/release-checklist.md`](release-checklist.md) and release notes.
- Public test, coverage, and mutation reports published via GitHub Pages.

---

## 9. Build Phases and Acceptance Criteria

Build strictly in sequence; do not start a phase until the preceding phase's exit criteria are met.

| Phase | Deliverables | Acceptance ("Done when") |
|---|---|---|
| **0. Foundation** | Repo layout, pinned versions, `verify` command, CI skeleton, design tokens, baseline docs, `SOURCES.md` | `verify` passes on a blank app in CI, and branch protection is active on `main` |
| **1. Engine** | `risk-engine` & `model-schema` packages, `preventr` reference fixtures, unit/property/parity tests, mutation testing | Parity tests match within tolerance and mutation floor is met (no UI yet) |
| **2. App** | Assessment, Result, Method, Privacy, Terms, Accessibility, 404 pages, print summary, offline support, light/dark themes | E2E happy & error paths pass across 3 browsers at mobile & desktop sizes, and zero-network-requests test passes |
| **3. Hardening** | Accessibility scans, visual regression, performance budgets, security headers & CSP, audits & CodeQL, manual SR & device passes | All gates green and known gaps list documented |
| **4. Launch prep** | Clinician wording review, final legal pages, separate subdomain & security-header hosting, zero-data uptime monitoring, release checklist | Checklist signed off and `v1.0.0` tagged |
| **5. Later** | UCI educational model & model lab page, opt-in browser history, additional languages, allow-listed embed | Each ships behind identical gates with its own model card |

---

## 10. Requirements Catalogue

Every requirement below maps to automated checks in [`docs/traceability.md`](traceability.md).

| ID | Requirement | Target phase |
|---|---|---|
| `REQ-001` | No health input value may ever be sent over the network | Phase 2 |
| `REQ-002` | Model file is plain JSON with SHA-256 checksum verified at build time | Phase 1 |
| `REQ-003` | No `.pkl` files anywhere in the repository or build output | Phase 0 |
| `REQ-004` | PREVENT TypeScript engine matches R `preventr` outputs within stated tolerance | Phase 1 |
| `REQ-005` | Risk engine output probability is always bounded between 0 and 1 | Phase 1 |
| `REQ-006` | Unit conversions (`mg/dL` / `mmol/L`, `kg` / `lb`, `cm` / `ft`) round-trip accurately | Phase 1 |
| `REQ-007` | Engine calculation is deterministic (identical inputs produce identical output) | Phase 1 |
| `REQ-008` | Eligibility gate displays "not applicable" outside valid age range or with existing CVD | Phase 2 |
| `REQ-009` | Result wording uses "estimate" and "not a diagnosis"; never "you have" or diagnosis phrasing | Phase 2 |
| `REQ-010` | Emergency notice appears on every page | Phase 2 |
| `REQ-011` | Zero serious or critical WCAG 2.2 AA accessibility issues on any page; 44 px min target size | Phase 3 |
| `REQ-012` | Performance budgets met (`LCP <= 2.5 s`, `CLS <= 0.1`, `INP <= 200 ms` on mid-range phone) | Phase 3 |
| `REQ-013` | Strict CSP with no inline scripts enforced | Phase 3 |
| `REQ-014` | Model version and last review date displayed in every result and footer | Phase 2 |
| `REQ-015` | Printable browser summary includes date, inputs, model version, and disclaimers | Phase 2 |
| `REQ-016` | Application works offline after the first visit | Phase 2 |
| `REQ-017` | Zero third-party scripts, external fonts, or trackers loaded | Phase 2 |
| `REQ-018` | Data pipeline deduplicates rows before splitting | Phase 1 |
| `REQ-019` | Patient-level train/test split prevents data leakage | Phase 1 |
| `REQ-020` | Three-step guided assessment with inline help, `inputmode` numeric keyboards, and unit toggles | Phase 2 |
| `REQ-021` | Result page displays single-sentence estimate, 100-person icon array, and ranked factor list | Phase 2 |
| `REQ-022` | Runtime schema validation (`zod`) on all inputs and model JSON; zero `dangerouslySetInnerHTML` | Phase 1 / 2 |
| `REQ-023` | Light and dark themes using shared `4`/`8 px` spacing and calm colour tokens (red emergency-only) | Phase 0 / 2 |
| `REQ-024` | Mobile-first `360 px` responsive layout without horizontal scroll; self-hosted variable font | Phase 2 |
| `REQ-025` | Security headers enforced (HSTS, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`) | Phase 3 |
| `REQ-026` | Required pages implemented: Home, Assessment, Result, Method, Privacy, Accessibility, Terms, 404 | Phase 2 |
| `REQ-027` | Single `npm run verify` command executes format, lint, type-check, tests, and build locally and in CI | Phase 0 |
| `REQ-028` | No personal names or author references in code, copy, docs, or metadata | Phase 0 |
