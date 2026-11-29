# ADR 0002 — Use AHA PREVENT equations as the Version 1 engine

Date: 2026-11-30
Status: Accepted

## Context

The project needs a risk equation whose inputs a person at home can actually
provide, backed by published validation on a large population. The tutorial
demo used a model trained on the UCI Heart Disease dataset (303 patients,
1988), which requires clinical test results the public does not have.

## Decision

Version 1 ships the AHA PREVENT equations (Khan et al., 2023). They were
derived and validated on large pooled cohorts and require only inputs available
from a routine check-up (age, sex, systolic BP, total cholesterol, HDL
cholesterol, diabetes status, smoking status, BMI, eGFR, statin use and
antihypertensive use — to be confirmed from the paper).

The coefficients and valid age range are taken from the primary paper, not
from memory. The R package `preventr` (MIT licence) is used as an independent
reference implementation when writing parity tests.

A model trained on open data (UCI or similar) will be added in Phase 5 as a
clearly labelled educational model.

## Consequences

- Phase 1 requires access to the PREVENT paper to read the exact coefficients.
- Parity tests run the TypeScript engine against reference results generated
  with `preventr`.
- The Method page must cite the paper correctly.
- The educational model and model lab page are deferred to Phase 5.
