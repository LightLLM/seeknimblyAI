# Regulatory Coverage — Honest Phase A Register

**Important:** This is a **coverage planning** document. It does **not** mean rules are validated, law is ingested, or answers are authoritative. No jurisdiction below is marked legally complete.

## Coverage states (engine vocabulary)

Aligned with backend coverage / review concepts:

| State | Meaning |
|-------|---------|
| `NOT_STARTED` | No meaningful work |
| `SOURCE_DISCOVERED` | Candidate official URLs identified |
| `INGESTED` | Documents stored with versions/hashes (not yet) |
| `REVIEWED` | Human expert review complete (not yet) |
| `ACTIVE_RULES` | Deterministic rules approved for sandbox math (not yet) |
| `EVALUATED` | Golden cases pass against authoritative sources (not yet) |

## Canada

### British Columbia (vertical-slice target)

| Topic | Coverage state | Notes |
|-------|----------------|-------|
| OVERTIME | `SOURCE_DISCOVERED` (planning) | DRAFT rule placeholder `EXAMPLE_CA_BC_OVERTIME` with **empty parameters** |
| VACATION | `SOURCE_DISCOVERED` (planning) | Listed in `knowledge/canada/bc/README.md` |
| MINIMUM_WAGE | `SOURCE_DISCOVERED` (planning) | Same |
| HOURS_OF_WORK | `SOURCE_DISCOVERED` (planning) | Same |
| Other ESA topics | `NOT_STARTED` | — |
| WorkSafeBC | `SOURCE_DISCOVERED` (seed URL only) | No extracts |
| Privacy (BC PIPA / OIPC) | `SOURCE_DISCOVERED` (seed URL only) | Product privacy ≠ legal Q&A coverage |

**Validated ACTIVE rules for BC: none.** API must abstain or return `NO_ACTIVE_RULE` for legal calculations.

### Other Canadian jurisdictions

Federal and other provinces/territories appear in discovery seeds (`knowledge/source_registry/seeds.json`) only. Topic-level coverage: **`NOT_STARTED`**.

## United States

| Scope | Coverage state | Notes |
|-------|----------------|-------|
| Federal DOL / FLSA / IRS / EEOC / OSHA seeds | `SOURCE_DISCOVERED` (URLs only) | No ACTIVE rules |
| Selected state seeds (CA, WA, OR, TX, NY, MA, IL, …) | `SOURCE_DISCOVERED` (URLs only) | No extracts or rules |
| Topic verticals (overtime, leave, etc.) | `NOT_STARTED` | — |

## Cross-cutting engine capabilities vs law

| Capability | Implementation | Legal coverage implication |
|------------|----------------|----------------------------|
| Source registry seeds | Implemented | Discovery ≠ authority |
| Citation registry | Scaffolded | No published reviewed versions |
| Change detection | Scaffolded | Not operating on live feeds |
| Conflict resolution | Scaffolded | No competing ACTIVE rules yet |
| Authority hierarchy | Scaffolded | Unused until multi-source answers exist |

## Activation checklist (any topic)

Before marking a topic `ACTIVE_RULES` / answering authoritatively in the sandbox:

1. Canonical URL + access terms confirmed.
2. Document version ingested with content hash.
3. Expert review of excerpt + effective dates.
4. Deterministic rule parameters filled and approved.
5. Golden evaluations reviewed against authoritative sources.
6. Citation IDs returned with every calculation/answer.

Until then, **abstain**.
