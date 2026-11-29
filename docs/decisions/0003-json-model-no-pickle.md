# ADR 0003 — Model shipped as versioned JSON with SHA-256 checksum

Date: 2026-11-30
Status: Accepted

## Context

Python's `pickle` format can execute arbitrary code when loaded. Shipping a
`.pkl` file is a security risk if the file is ever replaced or tampered with.

## Decision

Every model is exported as a plain JSON file paired with a SHA-256 checksum
file. The checksum is verified at build time and at load time in the browser.
No `.pkl` files are used anywhere in the build or runtime path. CI includes a
lint step that fails if any `.pkl` file is found.

## Consequences

- The ML export script writes JSON + checksum instead of pickle.
- The risk engine verifies the checksum before using the model.
- The `.gitignore` and CI lint exclude `.pkl` files.
