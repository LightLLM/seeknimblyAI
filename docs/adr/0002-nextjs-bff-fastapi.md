# ADR 0002 — Next.js BFF in front of FastAPI

## Status
Accepted (Phase A)

## Context
Existing auth, billing, and chat UX live in Next.js. Browser→FastAPI would duplicate session/CORS/secret handling.

## Decision
Browser calls Next.js (`app/api/regulatory/**`); Next.js forwards to FastAPI with verified identity. FastAPI is not production-deployed in Phase A.

## Consequences
Preserves landing/signup/credits; slower dual-stack local setup; clear seam for later private backend hosting.
