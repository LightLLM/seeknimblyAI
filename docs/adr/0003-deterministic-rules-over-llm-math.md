# ADR 0003 — Deterministic rules for money math

## Status
Accepted

## Context
LLMs are unreliable for wage/overtime arithmetic and invent citations.

## Decision
Use Python `Decimal` and allowlisted calculators. Only `ACTIVE` expert-reviewed rules may produce authoritative sandbox legal calculations. Abstain otherwise.

## Consequences
Fewer hallucinated numbers; slower geographic expansion; requires reviewer workflow.
