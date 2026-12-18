# British Columbia — Phase B vertical slice

**Status:** SOURCE_DISCOVERED for selected employment-standards topics.  
**Validated ACTIVE rules:** none.

## Intended first topics

- OVERTIME
- VACATION
- MINIMUM_WAGE
- HOURS_OF_WORK

## Required before authoritative sandbox answers

1. Confirm canonical URLs and access terms for BC Laws / gov.bc.ca employment standards materials.
2. Ingest approved documents with versioning and content hashes.
3. Expert review of extracted sections and effective dates.
4. Author ACTIVE deterministic rules with citations.
5. Golden evaluation cases reviewed against authoritative sources.

Until then, the API must abstain or return `NO_ACTIVE_RULE` for legal calculations.
