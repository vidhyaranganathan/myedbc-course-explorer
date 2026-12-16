// School & program types (ADR-011).
//
// camelCase shapes are API-facing (GET /api/schools). snake_case *Row types match
// the DB columns and the POST /api/schools payload. See src/lib/schools-mapper.ts.

export const PROGRAM_TYPES = [
  "AP", "IB", "French Immersion", "Academy", "Mini School", "Dual Credit", "Trades", "Other",
] as const;
export type ProgramType = (typeof PROGRAM_TYPES)[number];

export const PROGRAM_STATUSES = ["offered", "not_found", "exam_centre_only"] as const;
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];

// ── DB rows / POST payload (snake_case) ──────────────────────────────────────

export interface DistrictRow {
  sd: string;
  name: string;
  retrieved_on: string | null;
}

export interface SchoolRow {
  id: string;
  district_sd: string;
  name: string;
  url: string | null;
  grades: string | null;
  address: string | null;
  notes: string | null;
}

export interface ProgramRow {
  id: string;
  district_sd: string;
  school_id: string | null;
  type: ProgramType;
  name: string;
  details: string | null;
  status: ProgramStatus;
  source: string;
  also_source: string | null;
  schools: string[];
}

export interface SchoolsUpsertBody {
  districts?: DistrictRow[];
  schools?: SchoolRow[];
  programs?: ProgramRow[];
}

// ── API response (camelCase, nested) ─────────────────────────────────────────

export interface Program {
  id: string;
  type: ProgramType;
  name: string;
  details: string | null;
  status: ProgramStatus;
  source: string;
  alsoSource: string | null;
  /** District-wide programs only: school names the source lists. */
  schools: string[];
}

export interface School {
  id: string;
  name: string;
  url: string | null;
  grades: string | null;
  address: string | null;
  notes: string | null;
  programs: Program[];
}

export interface District {
  sd: string;
  name: string;
  retrievedOn: string | null;
  schools: School[];
  /** Programs that run district-wide rather than at one school. */
  programs: Program[];
}

export interface SchoolsResponse {
  districts: District[];
}
