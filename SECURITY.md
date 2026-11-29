# Security

## Reporting a vulnerability

**Please do not open a public GitHub issue for a security vulnerability.**

Use GitHub's private vulnerability reporting feature:

1. Go to the **Security** tab of this repository.
2. Click **Report a vulnerability**.
3. Fill in the details and submit.

We will acknowledge receipt within 48 hours and aim to publish a fix and
advisory within 90 days, depending on severity.

## Scope

The following are in scope:

- The web application and its client-side risk engine
- The CI pipeline and GitHub Actions workflows
- The model export and checksum verification

Out of scope: social engineering, physical attacks, issues in dependencies
that already have a public advisory (please open a Dependabot PR instead).

## Supported versions

| Version | Supported |
|---|---|
| Latest release on `main` | ✅ |
| Older releases | ❌ |

## Security design notes

- The risk model runs entirely in the browser. No health input is sent to a server.
- Model files are plain JSON with a SHA-256 checksum verified at build time.
- Dependencies are pinned and audited in CI with Dependabot keeping them current.
- Strict CSP with no inline scripts, HSTS, and a Permissions-Policy that
  denies camera, microphone and location.
- CodeQL, gitleaks and npm/pip audits run on every pull request and weekly.
