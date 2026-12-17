# Traceability

Every requirement has an ID in [`docs/product-spec.md`](product-spec.md).
This table links each ID to the tests that cover it.
Update this table in the same pull request that adds or changes a test.

## Format

| Requirement ID | Description | Test file(s) | Layer | Status |
|---|---|---|---|---|

## Requirements

| Requirement ID | Description | Test file(s) | Layer | Status |
|---|---|---|---|---|
| REQ-001 | No health input may be sent over the network | `tests/security/no-network-requests.spec.ts` | Security / E2E | [x] Active (Phase 2) |
| REQ-002 | Model file is JSON with SHA-256 checksum verified at build time | `tests/unit/model-schema.test.ts`, `tests/unit/model-integrity.test.ts`, `ml/tests/test_export_and_evaluate.py` | Unit / Cross-language | [x] Active (Phase 1) |
| REQ-003 | No `.pkl` files anywhere in the build output | `.github/workflows/ci.yml` (`no-pickle`) | Static | [x] Active (Phase 0) |
| REQ-004 | PREVENT equation output matches `preventr` within stated tolerance | `tests/parity/prevent-parity.test.ts` | Parity | [x] Active (Phase 1) |
| REQ-005 | Engine output is always between 0 and 1 | `tests/property/engine-invariants.test.ts`, `tests/unit/risk-engine.test.ts` | Unit / Property | [x] Active (Phase 1) |
| REQ-006 | Unit conversions round-trip without loss | `tests/property/unit-conversions.test.ts`, `tests/unit/risk-engine.test.ts` | Unit / Property | [x] Active (Phase 1) |
| REQ-007 | Same input always gives the same output | `tests/property/engine-invariants.test.ts` | Property | [x] Active (Phase 1) |
| REQ-008 | Eligibility gate shows "not applicable" outside valid age range | `tests/unit/risk-engine.test.ts`, `tests/component/result-view.test.tsx`, `tests/e2e/eligibility.spec.ts` | Unit / Component / E2E | [x] Active (Phase 2) |
| REQ-009 | Result wording uses "estimate" not "diagnosis" | `tests/unit/web-model-parity.test.ts`, `tests/component/result-view.test.tsx`, `tests/e2e/result-wording.spec.ts` | Static / Component / E2E | [x] Active (Phase 2) |
| REQ-010 | Emergency notice appears on every page | `tests/unit/web-model-parity.test.ts`, `tests/e2e/emergency-notice.spec.ts` | Unit / E2E | [x] Active (Phase 2) |
| REQ-011 | No serious or critical accessibility issues on any page | `tests/a11y/accessibility.spec.ts` | Accessibility | [x] Active (Phase 3) |
| REQ-012 | LCP <= 2.5 s, CLS <= 0.1, INP <= 200 ms on mid-range phone | `tests/perf/` | Performance | [ ] Phase 3 |
| REQ-013 | Strict CSP with no inline scripts | `tests/security/headers.spec.ts` | Security | [ ] Phase 3 |
| REQ-014 | Model version and last review date shown in every result | `tests/component/result-view.test.tsx`, `tests/e2e/result-metadata.spec.ts` | Component / E2E | [x] Active (Phase 2) |
| REQ-015 | Print summary includes date, inputs, model version and disclaimers | `tests/component/result-view.test.tsx`, `tests/e2e/print-summary.spec.ts` | Component / E2E | [x] Active (Phase 2) |
| REQ-016 | App works offline after first visit | `tests/e2e/offline.spec.ts` | E2E | [x] Active (Phase 2) |
| REQ-017 | No third-party scripts, fonts or trackers loaded | `tests/security/no-network-requests.spec.ts` | Security / E2E | [x] Active (Phase 2) |
| REQ-018 | Data pipeline deduplicates before train/test split | `ml/tests/test_deduplication.py` | Data validation | [x] Active (Phase 1) |
| REQ-019 | No data leakage across train/test split | `ml/tests/test_split.py` | Data validation | [x] Active (Phase 1) |
| REQ-020 | Three-step guided assessment with inline help, `inputmode`, unit toggles | `tests/component/assessment-flow.test.tsx`, `tests/e2e/assessment.spec.ts` | Component / E2E | [x] Active (Phase 2) |
| REQ-021 | Result page shows estimate sentence, 100-person icon array, ranked factors | `tests/component/result-view.test.tsx`, `tests/e2e/result-layout.spec.ts` | Component / E2E | [x] Active (Phase 2) |
| REQ-022 | Schema validation (`zod`) on inputs/model JSON; no `dangerouslySetInnerHTML` | `tests/unit/model-schema.test.ts`, `tests/unit/web-model-parity.test.ts`, `tests/component/assessment-flow.test.tsx` | Unit / Component / Static | [x] Active (Phase 2) |
| REQ-023 | Light and dark themes using `4`/`8 px` spacing and calm tokens | `tests/unit/design-tokens.test.ts`, `tests/visual/responsive.spec.ts` | Unit / Visual / A11y | [>] Theme switch & tokens active; screenshot diffs Phase 3 |
| REQ-024 | Mobile-first `360 px` layout without horizontal scroll; self-hosted font | `tests/visual/responsive.spec.ts` | Visual / E2E | [x] Active (Phase 2) |
| REQ-025 | Security headers (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) | `tests/security/headers.spec.ts` | Security | [ ] Phase 3 |
| REQ-026 | Required pages present: Home, Assessment, Result, Method, Privacy, A11y, Terms, 404 | `tests/e2e/navigation.spec.ts` | E2E | [x] Active (Phase 2) |
| REQ-027 | Single `npm run verify` command executes all local and CI gates | `.github/workflows/ci.yml` (`verify`) | Static / CI | [x] Active (Phase 0) |
| REQ-028 | No personal names or author references in code, copy, docs, or metadata | Review checklist / CI check | Static / Review | [x] Active (Phase 0) |

---

*Last updated: 2026-11-30. Add rows in the same PR as the requirement or test.*
