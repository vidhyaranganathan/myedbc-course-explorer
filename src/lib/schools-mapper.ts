// Pure mapping for schools & programs (ADR-011):
//   - toSchoolsResponse: flat DB rows → nested camelCase API response
//   - researchToPayload: docs/research/lower-mainland/*.json → POST /api/schools body
// Unit-testable without a DB.

import {
  PROGRAM_STATUSES, PROGRAM_TYPES,
  type District, type DistrictRow, type Program, type ProgramRow, type ProgramStatus,
  type ProgramType, type SchoolRow, type SchoolsResponse, type SchoolsUpsertBody,
} from "./school-types";

export const DISTRICT_COLUMNS = "sd, name, retrieved_on";
export const SCHOOL_COLUMNS = "id, district_sd, name, url, grades, address, notes";
export const PROGRAM_COLUMNS =
  "id, district_sd, school_id, type, name, details, status, source, also_source, schools";

function toProgram(row: ProgramRow): Program {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    details: row.details,
    status: row.status,
    source: row.source,
    alsoSource: row.also_source,
    schools: row.schools ?? [],
  };
}

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);

/** Nest flat rows: district → schools → programs, plus district-wide programs. */
export function toSchoolsResponse(
  districts: DistrictRow[],
  schools: SchoolRow[],
  programs: ProgramRow[]
): SchoolsResponse {
  const bySchool = new Map<string, Program[]>();
  const byDistrict = new Map<string, Program[]>();
  for (const p of programs) {
    const bucket = p.school_id ? bySchool : byDistrict;
    const key = p.school_id ?? p.district_sd;
    const list = bucket.get(key) ?? [];
    list.push(toProgram(p));
    bucket.set(key, list);
  }

  const out: District[] = districts.map((d) => ({
    sd: d.sd,
    name: d.name,
    retrievedOn: d.retrieved_on,
    schools: schools
      .filter((s) => s.district_sd === d.sd)
      .map((s) => ({
        id: s.id,
        name: s.name,
        url: s.url,
        grades: s.grades,
        address: s.address,
        notes: s.notes,
        programs: bySchool.get(s.id) ?? [],
      }))
      .sort(byName),
    programs: byDistrict.get(d.sd) ?? [],
  }));
  return { districts: out.sort(byName) };
}

// ── Research JSON → payload ──────────────────────────────────────────────────

/** Shape of one docs/research/lower-mainland/sdNN-*.json file (loosely typed). */
export interface ResearchFile {
  district: string;
  sd: string;
  retrieved?: string;
  schools: {
    name: string;
    url?: string;
    grades?: string;
    address?: string;
    note?: string;
    notes?: string;
    programs: ResearchProgram[];
  }[];
  district_programs: (ResearchProgram & { schools?: string[] })[];
}

interface ResearchProgram {
  type: string;
  name: string;
  details?: string;
  status?: string;
  source: string;
  also_source?: string;
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Slug capped at `max` chars (program names can be long sentences). */
function shortSlug(s: string, max = 60): string {
  return slugify(s).slice(0, max).replace(/-+$/, "");
}

/** Returns `base`, or `base-2`, `base-3`… if already taken. Mutates `taken`. */
function uniqueId(base: string, taken: Set<string>): string {
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

function asType(t: string): ProgramType {
  if ((PROGRAM_TYPES as readonly string[]).includes(t)) return t as ProgramType;
  throw new Error(`Unknown program type: ${t}`);
}

function asStatus(s: string | undefined): ProgramStatus {
  if (s === undefined) return "offered";
  if ((PROGRAM_STATUSES as readonly string[]).includes(s)) return s as ProgramStatus;
  throw new Error(`Unknown program status: ${s}`);
}

/** Convert research files into the POST /api/schools body. Throws on bad types/status. */
export function researchToPayload(files: ResearchFile[]): Required<SchoolsUpsertBody> {
  const districts: DistrictRow[] = [];
  const schools: SchoolRow[] = [];
  const programs: ProgramRow[] = [];
  const schoolIds = new Set<string>();
  const programIds = new Set<string>();

  for (const f of files) {
    const sdKey = slugify(f.sd);
    districts.push({ sd: f.sd, name: f.district, retrieved_on: f.retrieved ?? null });

    const program = (p: ResearchProgram, owner: string, schoolId: string | null, listed: string[]) => {
      programs.push({
        id: uniqueId(`${owner}-${slugify(p.type)}-${shortSlug(p.name)}`, programIds),
        district_sd: f.sd,
        school_id: schoolId,
        type: asType(p.type),
        name: p.name,
        details: p.details || null,
        status: asStatus(p.status),
        source: p.source,
        also_source: p.also_source ?? null,
        schools: listed,
      });
    };

    for (const s of f.schools) {
      const id = uniqueId(`${sdKey}-${slugify(s.name)}`, schoolIds);
      schools.push({
        id,
        district_sd: f.sd,
        name: s.name,
        url: s.url || null,
        grades: s.grades ?? null,
        address: s.address ?? null,
        notes: s.notes ?? s.note ?? null,
      });
      for (const p of s.programs) program(p, id, id, []);
    }
    for (const p of f.district_programs) program(p, `${sdKey}-district`, null, p.schools ?? []);
  }
  return { districts, schools, programs };
}
