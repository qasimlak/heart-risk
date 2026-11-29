# Risk Register

Risks are assessed by **likelihood** (1–5) and **impact** (1–5).
Score = likelihood × impact. Risks with score ≥ 12 are high priority.

Update this register in the same pull request that changes a control or test.

## Register

| ID | Risk | Likelihood | Impact | Score | Controls and tests | Status |
|---|---|---|---|---|---|---|
| R-001 | Health input sent over network (privacy breach) | 2 | 5 | 10 | REQ-001, REQ-017; network assertion test in CI | ⬜ Open |
| R-002 | Unsafe result wording read as a diagnosis | 3 | 5 | 15 | REQ-009; wording review in release checklist; clinician sign-off | ⬜ Open |
| R-003 | PREVENT equation implemented incorrectly | 2 | 5 | 10 | REQ-004; parity tests against R `preventr` | ⬜ Open |
| R-004 | Pickle file introduced into build | 1 | 5 | 5 | REQ-003; CI lint blocks `.pkl` | ⬜ Open |
| R-005 | Model JSON tampered with or swapped | 1 | 5 | 5 | REQ-002; SHA-256 checksum verified at build time | ⬜ Open |
| R-006 | Duplicate records split across train and test sets inflating accuracy | 3 | 4 | 12 | REQ-018, REQ-019; deduplication and split tests | ⬜ Open |
| R-007 | Accessibility failures excluding users | 3 | 4 | 12 | REQ-011; axe-core in CI, manual screen reader check | ⬜ Open |
| R-008 | Performance budget exceeded on mid-range device | 2 | 3 | 6 | REQ-012; Lighthouse CI | ⬜ Open |
| R-009 | Dependency supply-chain attack | 2 | 4 | 8 | npm audit, pip-audit, Dependabot, CodeQL, pinned actions | ⬜ Open |
| R-010 | Secret or credential committed to repo | 1 | 5 | 5 | gitleaks in CI with push protection | ⬜ Open |
| R-011 | Tool classified as medical device software | 2 | 5 | 10 | Wording controls; clinician review before launch; legal pages | ⬜ Open |
| R-012 | UCI data duplicates inflate educational model accuracy | 3 | 3 | 9 | REQ-018; deduplication step in ML pipeline | ⬜ Open |

---

*Last updated: 2026-11-30.*
