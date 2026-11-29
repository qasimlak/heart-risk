# Release Checklist

Complete this checklist before tagging any release. Each item must be checked
by a human. Add the date and initials next to each item when done.

---

## Code and tests

- [ ] All CI checks green on the release commit
- [ ] No open `p0` or `p1` issues
- [ ] Coverage and mutation floors met (see test plan)
- [ ] Parity tests passing within stated tolerance
- [ ] Nightly Playwright suite green in Chromium, Firefox and WebKit
- [ ] Zero-network-requests-with-inputs test passing
- [ ] Lighthouse CI budgets met (LCP, CLS, INP)
- [ ] No serious or critical axe-core findings
- [ ] Manual keyboard-only walkthrough complete
- [ ] Manual VoiceOver walkthrough complete
- [ ] Manual NVDA walkthrough complete
- [ ] Real-device pass on one iPhone
- [ ] Real-device pass on one Android phone

## Security

- [ ] `npm audit` — no high or critical vulnerabilities
- [ ] `pip-audit` — no high or critical vulnerabilities
- [ ] CodeQL scan clean
- [ ] gitleaks scan clean
- [ ] Security headers and CSP verified in production environment
- [ ] Dependabot PRs are merged or have an agreed plan

## Content and medical safety

- [ ] All result wording reviewed — uses "estimate", never "diagnosis"
- [ ] Emergency notice present on every page
- [ ] Eligibility gate enforces correct age range
- [ ] Model version and last review date shown in result and printed summary
- [ ] Method page accurate and up to date
- [ ] Clinician review complete and sign-off documented (privately)
- [ ] No treatment, medication or diet advice anywhere

## Legal and documentation

- [ ] Terms and disclaimer page reviewed
- [ ] Privacy notice reviewed
- [ ] Accessibility statement reviewed
- [ ] SOURCES.md up to date with all dataset and equation sources
- [ ] CHANGELOG.md entry written for this version
- [ ] Model card current for the shipped model version
- [ ] Known gaps list updated

## Deployment

- [ ] Hosting environment verified (security headers, HSTS, CSP)
- [ ] Uptime monitoring active (no user data logged)
- [ ] Version tag applied (`vX.Y.Z`)
- [ ] GitHub release created with changelog entry

---

*Sign off: [ Date ] [ Initials ]*
