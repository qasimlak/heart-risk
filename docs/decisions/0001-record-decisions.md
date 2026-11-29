# ADR 0001 — Record architecture decisions

Date: 2026-11-30
Status: Accepted

## Context

The project needs a lightweight way to record significant technical and product
decisions so that anyone reading the repository can understand why things are
the way they are, not just what they are.

## Decision

We will use short Architecture Decision Records (ADRs) stored in
`docs/decisions/`. Each file is named `NNNN-short-title.md` and contains:

- **Date** and **Status** (Proposed / Accepted / Superseded / Deprecated)
- **Context** — why the decision was needed
- **Decision** — what was decided
- **Consequences** — what changes as a result

Decisions are written in the present tense and merged via pull request.
To supersede a decision, add a new ADR and update the status of the old one.

## Consequences

Future decisions will be easy to find. The rationale for the engine choice,
hosting, licence and other key choices will be on record in the repository.
