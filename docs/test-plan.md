# Test Plan

## 1. Scope

This plan covers all automated and manual testing for the heart-risk project.
It applies from Phase 0 onwards. Layers are added as phases progress.

## 2. Test layers and tools

| Layer | Tools | When run | Phase introduced |
|---|---|---|---|
| Static checks | tsc, ESLint, Prettier, ruff, mypy | Every PR and push to main | 0 |
| Unit | Vitest, pytest | Every PR and push to main | 1 |
| Property-based | fast-check, Hypothesis | Every PR | 1 |
| Mutation | Stryker, mutmut | Every PR (risk engine only) | 1 |
| Parity | Vitest + reference results from R `preventr` | Every PR | 1 |
| Data validation | pandera / Great Expectations, pytest | Before any model export | 1 |
| Model quality | pytest + generated report | Before any model export | 1 |
| Component | Testing Library | Every PR | 2 |
| End to end | Playwright (Chromium, Firefox, WebKit) | Smoke on PR, full run nightly | 2 |
| Accessibility | axe-core + Playwright, manual VoiceOver + NVDA | Automated on PR, manual each release | 3 |
| Visual regression | Playwright screenshots | PR (reviewed) | 3 |
| Performance | Lighthouse CI | PR | 3 |
| Security | npm audit, pip-audit, CodeQL, gitleaks, Playwright network assertions | PR and weekly | 0 |
| Exploratory / manual | Charter-based sessions, real device | Before each release | 3 |

## 3. Coverage and mutation floors

To be agreed at the start of Phase 1 and recorded here as a pull request.
Provisional targets:

- Risk engine unit coverage: 90 % line and branch
- Risk engine mutation score: 80 %

## 4. Parity tolerance

The TypeScript engine must match the R `preventr` reference implementation
within an absolute difference of 0.0001 on the output probability for all
generated test cases. The tolerance and test-case count are confirmed in Phase 1.

## 5. Environments

| Environment | Purpose |
|---|---|
| Local (developer machine) | `npm run verify` — same command as CI |
| CI (GitHub Actions) | Every PR and push to main |
| Nightly CI | Full Playwright suite, weekly security scan |
| GitHub Pages | Published test reports |

## 6. Exit criteria per phase

| Phase | Must pass before moving on |
|---|---|
| 0 | CI skeleton green, branch protection active |
| 1 | Parity tests match, mutation floor met |
| 2 | E2E smoke suite green in three browsers, zero-network test passes |
| 3 | All gates green, known gaps list written |
| 4 | Release checklist signed off |

## 7. Known gaps

*To be populated as testing proceeds. Each gap states what is not tested and why.*

---

*Last updated: 2026-11-30.*
