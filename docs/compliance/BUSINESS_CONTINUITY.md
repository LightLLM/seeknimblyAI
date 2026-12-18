# Business Continuity (Draft)

## Objectives (proposed, not committed)

- RTO (API): TBD after hosting choice
- RPO (DB): TBD (automated backups required before production)

## Phase A reality

- Backend runs locally / Compose only
- No paid DR site
- Frontend continues on Vercel independently of Nimble backend

## Dependencies

Postgres with pgvector, secrets, approved model gateway (future).
