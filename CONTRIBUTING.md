# Contributing

Thank you for your interest in this project.

## Ground rules

- Every change starts with an issue. Open one before writing code.
- Use the issue templates in `.github/ISSUE_TEMPLATE/` to give the right context.
- One pull request per issue. Keep pull requests small and focused.
- All commits must follow [Conventional Commits](https://www.conventionalcommits.org/).
- No personal names or author references in code, copy, docs or metadata.

## Development setup

**Prerequisites**: Node 22+ and Python 3.12+. Exact versions are pinned in
`.nvmrc` and `.python-version` (added in Phase 1).

```bash
# Clone
git clone https://github.com/qasimlak/heart-risk.git
cd heart-risk

# Install Node dependencies (once packages/apps exist)
npm install

# Install Python dependencies (once ml/ code exists)
cd ml && pip install -r requirements-dev.txt

# Run all checks (same command as CI)
npm run verify
```

## Commit messages

Format: `<type>(<scope>): <description>`

| Type | Use for |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `test` | Adding or changing tests |
| `docs` | Documentation only |
| `chore` | Build, config or tooling |
| `refactor` | Code change that is not a feat or fix |
| `perf` | Performance improvement |
| `ci` | CI workflow changes |
| `security` | Security-related changes |

Example: `feat(engine): add PREVENT equation coefficients`

## Pull request checklist

The pull request template will remind you, but in short:

- [ ] Tests added or updated
- [ ] Docs updated if the behaviour changed
- [ ] Wording reviewed for medical safety (no "diagnosis", "you have", etc.)
- [ ] No new network calls that carry health data
- [ ] `npm run verify` passes locally

## Reporting a bug

Use the **Bug** issue template. Include steps to reproduce, expected and actual
results, and any evidence (screenshots, logs).

## Proposing a feature

Use the **Feature** issue template. Describe the problem, the proposal and an
acceptance checklist.

## Security vulnerabilities

See [SECURITY.md](SECURITY.md) for responsible disclosure.
