# ADR 0001 — Modular monolith for MVP

## Status
Accepted (Phase A)

## Context
The regulatory engine needs agents, ingestion, retrieval, and APIs. Microservices would multiply auth, networking, and ops cost before product-market fit.

## Decision
Ship a modular monolith (`backend/app/*`) with separate processes only for ingestion/workers when network isolation requires it.

## Consequences
Faster iteration; clearer module boundaries; delayed service split until justified.
