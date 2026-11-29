# Roadmap

This document tracks the planned phases of the project, their execution order,
and their current status. It is updated by pull request referencing an issue.

## Status legend

| Symbol | Meaning |
|--------|---------|
| [ ] | Not started |
| [>] | In progress |
| [x] | Complete |
| [~] | Paused or blocked |

---

## Proposed Execution Order

1. **Complete Phase 0 — Foundation** (`#8` -> `#9` -> `#10` -> `#11`) until `npm run verify` passes on a blank Next.js app in CI.
2. **Proceed to Phase 1 — Engine** (issues opened when Phase 0 closes): `model-schema`, `risk-engine`, PREVENT coefficients from primary paper, R `preventr` parity fixtures, unit/property/parity/mutation gates.
3. **Proceed sequentially through Phases 2–5** — each phase opens its scoped issues only once the previous phase's exit gate is green.

---

## Phase 0 - Foundation

*Done when: `verify` passes on a blank app in CI, and branch protection is on.*

| # | Task | Issue | Status |
|---|---|---|---|
| 0.1 | Repo and folder structure, pinned Node & Python versions | #9 | [x] |
| 0.2 | `verify` command, blank Next.js app, and CI verify gate | #10 | [x] |
| 0.3 | Design tokens (calm palette, spacing & type scales) | #11 | [x] |
| 0.4 | Product specification, baseline docs, traceability, and `SOURCES.md` | #8 | [x] |
| 0.5 | Branch protection on `main` and repository security settings | #6 | [x] |

---

## Phase 1 - Engine

*Done when: parity tests match within tolerance and mutation floor is met, with no UI.*

| # | Task | Status |
|---|---|---|
| 1.1 | Risk engine package scaffold (`packages/risk-engine`) | [ ] |
| 1.2 | Shared input & model package schemas (`packages/model-schema`, `zod`) | [ ] |
| 1.3 | PREVENT equation implementation (coefficients from primary paper) | [ ] |
| 1.4 | Reference results generated from R `preventr` and JSON checksum export | [ ] |
| 1.5 | Unit tests - conversions, validators, equation terms, model integrity | [ ] |
| 1.6 | Property-based tests (`fast-check`, Hypothesis) | [ ] |
| 1.7 | Parity tests against `preventr` reference results | [ ] |
| 1.8 | Mutation testing (Stryker, `mutmut`) - floor confirmed in test plan | [ ] |

---

## Phase 2 - App

*Done when: e2e happy and error paths pass in three browsers, zero-network-requests-with-inputs test passes.*

| # | Task | Status |
|---|---|---|
| 2.1 | Guided three-step assessment pages with inline help and unit toggles | [ ] |
| 2.2 | Result page with 100-person icon array, ranked factors, and eligibility gate | [ ] |
| 2.3 | Method page (sources, formulas, validation, limitations, changelog) | [ ] |
| 2.4 | Privacy, Terms and disclaimer, Accessibility, Home, and 404 pages | [ ] |
| 2.5 | Printable summary generated in browser | [ ] |
| 2.6 | Offline support (service worker) | [ ] |
| 2.7 | Light and dark themes | [ ] |

---

## Phase 3 - Hardening

*Done when: every automated and manual gate is green and the known gaps list is written.*

| # | Task | Status |
|---|---|---|
| 3.1 | Accessibility scans (`axe-core`) and keyboard-only flows | [ ] |
| 3.2 | Visual regression baseline (`360`, `768`, `1440 px`; light & dark) | [ ] |
| 3.3 | Performance budgets enforced via Lighthouse CI | [ ] |
| 3.4 | Security headers and strict CSP verified | [ ] |
| 3.5 | Manual screen reader (VoiceOver, NVDA) and real-device (iOS, Android) passes | [ ] |
| 3.6 | Known gaps list written in `docs/test-plan.md` | [ ] |

---

## Phase 4 - Launch Prep

*Done when: release checklist is signed off and `v1.0.0` is tagged.*

| # | Task | Status |
|---|---|---|
| 4.1 | Clinician review of all wording and Method page | [ ] |
| 4.2 | Final legal pages review | [ ] |
| 4.3 | Dedicated subdomain and hosting configured with security headers | [ ] |
| 4.4 | Uptime monitoring (zero user data) | [ ] |
| 4.5 | Release checklist signed off | [ ] |
| 4.6 | Tag `v1.0.0` | [ ] |

---

## Phase 5 - Later

*Done when: each addition ships behind the same gates with its own model card.*

| # | Task | Status |
|---|---|---|
| 5.1 | Educational model engine (UCI dataset with deduplication) | [ ] |
| 5.2 | Model lab page | [ ] |
| 5.3 | Opt-in browser-only history with one-click delete | [ ] |
| 5.4 | Additional languages | [ ] |
| 5.5 | Embeddable version with `frame-ancestors` allow-list | [ ] |

---

*Last updated: 2026-11-30. Changes require a pull request referencing an issue.*
