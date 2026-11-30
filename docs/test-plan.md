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

Confirmed in Phase 1:

- Risk engine unit coverage (`packages/risk-engine`): `>= 90%` line and branch (enforced by `vitest run --coverage` inside `npm run verify`; current measured Phase 1 result: `100%` lines, `100%` branches, `100%` functions, `100%` statements).
- Risk engine mutation score (`packages/risk-engine` via Stryker `npm run test:mutation`): `>= 80%` (current measured Phase 1 result: `94.03%`, `394/419` mutants killed).
- ML pipeline mutation testing (`ml/src/heart_risk_ml` via `mutmut==3.9.0` configured in `ml/pyproject.toml`): initial baseline run (`473` killed, `2` timeout, `555` survived across `1030` mutants; see Known gaps).

## 4. Parity tolerance

The TypeScript engine matches the R `preventr` (`0.12.2`) reference implementation
within an absolute difference of `0.0001` on the output probability across `240`
generated test vectors (`720` outcomes covering `10yr` and `30yr`, `total_cvd`,
`ascvd`, and `hf`, female and male, `mg/dL` and `mmol/L`, and spline/age edge
bounds) verified in `tests/parity/prevent-parity.test.ts` (observed max unrounded
probability difference `<= 1e-9`; exact match on 3-decimal `roundHalfUp`).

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
| 2 | E2E smoke suite green in three browsers, zero-network test passes (`140 / 140` Playwright specs passed across Chromium, Firefox, WebKit, and 360 px mobile; `npm run verify` 14 / 14 PASS) |
| 3 | All gates green, known gaps list written |
| 4 | Release checklist signed off |

## 7. Known gaps

1. **Python ML pipeline `mutmut` score below 80%:** Initial `mutmut 3.9.0` baseline across `ml/src/heart_risk_ml` (`prevent_coefficients.py` excluded as constant lookup table) scored `473` killed and `2` timeouts vs `555` survived (`1030` total), largely due to unasserted Markdown model card prose in `export_prevent.py` and unexercised negative error-message branches in `split.py` and `evaluate.py`.
2. **Mutation testing cadence:** `npm run test:mutation` (Stryker, ~2 min) and `mutmut run` (~9 min on Windows) run manually / per milestone gate rather than inside `npm run verify` on every commit; `npm run verify` enforces `>= 90%` coverage and all `240` R `preventr` parity cases on every PR.
3. **Scope of V1 PREVENT model:** Optional UACR, HbA1c, and ZIP-code SDI predictors are out of scope for Version 1 (`docs/product-spec.md`).
4. **Dev-only npm advisories:** `npm audit --omit=dev` reports `0` runtime vulnerabilities; `@stryker-mutator/core` pulls in 5 moderate upstream dev-only advisories (`minimatch`, `qs`), none bundled into the web app.

---

*Last updated: 2026-11-30.*
