-- BC Course Finder — Schools & programs migration (ADR-011)
-- Run once in the Supabase SQL Editor (after migrate.sql). Safe to re-run.
--
-- Source: docs/research/lower-mainland/*.json (official district sites + school
-- course booklets). Build a payload with `npx tsx scripts/build-schools-payload.ts`,
-- then load it with `npm run db:load -- <payload.json>`, which POSTs to the
-- secret-gated /api/schools (ADR-007).
--
-- Schema: 3 tables
--   districts — one row per school district (e.g. SD35 Langley).
--   schools   — one row per secondary / alternate school in a district.
--   programs  — one row per program (AP, IB, French Immersion, Academy, …).
--               school_id NULL = district-wide program (e.g. Youth Train in Trades).
--
-- To reset: DROP TABLE IF EXISTS programs, schools, districts CASCADE; then re-run.

CREATE TABLE IF NOT EXISTS districts (
  sd           text PRIMARY KEY,          -- e.g. 'SD35'
  name         text NOT NULL,             -- e.g. 'Langley'
  retrieved_on date                       -- when the research was gathered
);

CREATE TABLE IF NOT EXISTS schools (
  id          text PRIMARY KEY,           -- stable slug, e.g. 'sd35-walnut-grove-secondary'
  district_sd text NOT NULL REFERENCES districts (sd) ON DELETE CASCADE,
  name        text NOT NULL,
  url         text,
  grades      text,
  address     text,
  notes       text
);

CREATE TABLE IF NOT EXISTS programs (
  id          text PRIMARY KEY,           -- stable slug from district/school/type/name
  district_sd text NOT NULL REFERENCES districts (sd) ON DELETE CASCADE,
  school_id   text REFERENCES schools (id) ON DELETE CASCADE,
  type        text NOT NULL CHECK (type IN (
                'AP', 'IB', 'French Immersion', 'Academy', 'Mini School',
                'Dual Credit', 'Trades', 'Other')),
  name        text NOT NULL,
  details     text,
  -- offered: confirmed on a source page; not_found: searched, nothing found;
  -- exam_centre_only: school hosts exams but doesn't teach the courses.
  status      text NOT NULL DEFAULT 'offered'
                CHECK (status IN ('offered', 'not_found', 'exam_centre_only')),
  source      text NOT NULL,              -- URL(s) the fact was read from
  also_source text,
  schools     text[] NOT NULL DEFAULT '{}' -- district-wide programs: school names listed on the source
);

CREATE INDEX IF NOT EXISTS idx_schools_district  ON schools (district_sd);
CREATE INDEX IF NOT EXISTS idx_programs_district ON programs (district_sd);
CREATE INDEX IF NOT EXISTS idx_programs_school   ON programs (school_id);
CREATE INDEX IF NOT EXISTS idx_programs_type     ON programs (type);

-- RLS on, no policies: only the server-side service_role key (which bypasses
-- RLS) can read or write. The browser goes through /api/schools (ADR-007).
ALTER TABLE districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools   ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs  ENABLE ROW LEVEL SECURITY;
