# ADR 0004 — Synthetic sandbox isolation

## Status
Accepted

## Context
Product must never connect to live HRIS/payroll/banking/government systems or process real employee records.

## Decision
Hard-disable connectors; mark all scenarios `is_synthetic=true`; block sensitive patterns; separate knowledge vs sandbox vs account data.

## Consequences
No “demo integrations” shortcuts; marketing copy must not imply live connectors.
