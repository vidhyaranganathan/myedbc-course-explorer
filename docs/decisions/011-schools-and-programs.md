# ADR-011: Add Schools and Programs (Lower Mainland)

**Status**: Accepted
**Date**: 2026-12-16
**Amends**: ADR-007, ADR-009 (API surface is no longer courses-only)

## Context

The app lists BC's provincial courses, but students plan around what their
*school* offers: AP, IB, French Immersion, academies, dual credit and trades
programs. That information is scattered across district sites and per-school
course booklets.

We researched 7 Lower Mainland districts (Langley, Surrey, Vancouver, New
Westminster, Burnaby, Maple Ridge–Pitt Meadows, Coquitlam): 83 schools and
~470 programs, each with a source URL and a `status` (`offered`, `not_found`,
`exam_centre_only`). The raw data lives in `docs/research/lower-mainland/`.

## Decision

Add three tables and one API resource, following the ADR-007 gateway pattern.

- **Tables** (`scripts/migrate-schools.sql`): `districts`, `schools`,
  `programs`. `programs.school_id` is NULL for district-wide programs. RLS on,
  no policies — only the server-side service_role key reaches them.
- **API** (`src/app/api/schools/route.ts`):
  - `GET /api/schools` — public; all districts with their schools and programs,
    nested. Small (~100 KB), so the client loads it once, like `/api/courses`.
  - `POST /api/schools` — secret-gated (`X-Api-Key` = `API_WRITE_SECRET`)
    upsert of `{ districts, schools, programs }`.
- **Load path**: `scripts/build-schools-payload.ts` turns the research JSON into
  a payload; `npm run db:load` posts it (the loader picks the endpoint from the
  payload's keys).
- **Every program keeps its source URL** so the UI can link to it.
- **No link to `courses` yet.** Program names are free text from booklets, not
  BC course codes. Matching (e.g. "AP Calculus 12" → a course code) is a later
  step.

## Consequences

**Positive:**
- Students can see what each school offers, with a link to the source.
- Same security model as courses: one gateway, secret-gated writes, RLS on.

**Negative:**
- Data goes stale every school year; it needs a yearly refresh.
- Upsert never deletes: a program dropped from a booklet stays until removed by
  hand (or the tables are reset and reloaded).
- Some schools are only partly covered (booklets on blocked third-party hosts).

**When to revisit:**
- When adding districts outside the Lower Mainland, or linking programs to
  course codes.
- If a district publishes machine-readable program data.
