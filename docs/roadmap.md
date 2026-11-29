# Roadmap

This document tracks the planned phases of the project and their current status.
It is updated by pull request; every change must reference an issue.

## Status legend

| Symbol | Meaning |
|--------|---------|
| [ ] | Not started |
| [>] | In progress |
| [x] | Complete |
| [~] | Paused or blocked |

---

## Phase 0 - Foundation

*Done when: `verify` passes on a blank app in CI, and branch protection is on.*

| # | Task | Status |
|---|------|--------|
| 0.1 | Repo and folder structure | [x] |
| 0.2 | `verify` command and CI skeleton | [>] |
| 0.3 | Design tokens (placeholder) | [ ] |
| 0.4 | Empty docs and SOURCES.md | [x] |
| 0.5 | Branch protection on `main` | [ ] |

---

## Phase 1 - Engine

*Done when: parity tests match within tolerance and mutation floor is met, with no UI.*

| # | Task | Status |
|---|------|--------|
| 1.1 | Risk engine package scaffold | [ ] |
| 1.2 | Model schema (zod) | [ ] |
| 1.3 | PREVENT equation implementation | [ ] |
| 1.4 | Reference results from R `preventr` | [ ] |
| 1.5 | Unit tests - conversions, validators, equation terms | [ ] |
| 1.6 | Property-based tests (fast-check) | [ ] |
| 1.7 | Parity tests against reference results | [ ] |
| 1.8 | Mutation testing (Stryker) - floor TBD in test plan | [ ] |

---

## Phase 2 - App

*Done when: e2e happy and error paths pass in three browsers, zero-network-requests-with-inputs test passes.*

| # | Task | Status |
|---|------|--------|
| 2.1 | Assessment pages (three steps) | [ ] |
| 2.2 | Result page with icon array | [ ] |
| 2.3 | Method page | [ ] |
| 2.4 | Privacy, Terms, Accessibility pages | [ ] |
| 2.5 | Print summary | [ ] |
| 2.6 | Offline support (service worker) | [ ] |
| 2.7 | Light / dark theme | [ ] |

---

## Phase 3 - Hardening

| # | Task | Status |
|---|------|--------|
| 3.1 | Accessibility scans (axe-core) and keyboard-only flows | [ ] |
| 3.2 | Visual regression baseline | [ ] |
| 3.3 | Performance budgets (Lighthouse CI) | [ ] |
| 3.4 | Security headers and CSP | [ ] |
| 3.5 | Manual screen reader and real-device passes | [ ] |
| 3.6 | Known gaps list written | [ ] |

---

## Phase 4 - Launch Prep

| # | Task | Status |
|---|------|--------|
| 4.1 | Clinician review of all wording | [ ] |
| 4.2 | Final legal pages | [ ] |
| 4.3 | Subdomain and hosting with security headers | [ ] |
| 4.4 | Uptime monitoring (no user data) | [ ] |
| 4.5 | Release checklist signed off | [ ] |
| 4.6 | Tag v1.0.0 | [ ] |

---

## Phase 5 - Later

| # | Task | Status |
|---|------|--------|
| 5.1 | Educational model engine (UCI dataset) | [ ] |
| 5.2 | Model lab page | [ ] |
| 5.3 | Opt-in local history | [ ] |
| 5.4 | Additional languages | [ ] |
| 5.5 | Embeddable version | [ ] |

---

*Last updated: 2026-11-30. Changes require a pull request referencing an issue.*
