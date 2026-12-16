import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase-server";
import { secretMatches, upsertBatches } from "@/lib/api-write";
import {
  DISTRICT_COLUMNS, PROGRAM_COLUMNS, SCHOOL_COLUMNS, toSchoolsResponse,
} from "@/lib/schools-mapper";
import type { DistrictRow, ProgramRow, SchoolRow, SchoolsUpsertBody } from "@/lib/school-types";

const READ_PAGE_SIZE = 1000; // PostgREST caps a select at ~1000 rows; page through for reads

/** Generic 500 — log the real error server-side, never leak DB internals to the client. */
function serverError(context: string, err: unknown): NextResponse {
  console.error(`[api/schools] ${context}:`, err);
  return NextResponse.json({ error: "internal server error" }, { status: 500 });
}

/** Read every row of a table, ordered by `orderBy`, paging past the PostgREST cap. */
async function readAll<T>(
  supabase: SupabaseClient,
  table: string,
  columns: string,
  orderBy: string
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += READ_PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order(orderBy, { ascending: true })
      .range(from, from + READ_PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as T[];
    all.push(...page);
    if (page.length < READ_PAGE_SIZE) break;
  }
  return all;
}

/**
 * GET /api/schools — all districts, nested with their schools and programs (ADR-011).
 * Small enough to load once on the client, like GET /api/courses.
 */
export async function GET() {
  try {
    const supabase = createServerClient();
    const [districts, schools, programs] = await Promise.all([
      readAll<DistrictRow>(supabase, "districts", DISTRICT_COLUMNS, "sd"),
      readAll<SchoolRow>(supabase, "schools", SCHOOL_COLUMNS, "id"),
      readAll<ProgramRow>(supabase, "programs", PROGRAM_COLUMNS, "id"),
    ]);
    // Data changes only on re-sync, so let the CDN cache it briefly (cost/DoS guard).
    return NextResponse.json(toSchoolsResponse(districts, schools, programs), {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch (err) {
    return serverError("GET", err);
  }
}

/**
 * POST /api/schools — bulk upsert, secret-gated (ADR-007, ADR-011).
 * Body: { districts: DistrictRow[], schools: SchoolRow[], programs: ProgramRow[] }
 * Header: X-Api-Key must equal API_WRITE_SECRET.
 * Written parent-first (districts → schools → programs) so foreign keys resolve.
 */
export async function POST(request: NextRequest) {
  if (!secretMatches(request.headers.get("x-api-key"), process.env.API_WRITE_SECRET)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: SchoolsUpsertBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const districts = Array.isArray(body?.districts) ? body.districts : [];
  const schools = Array.isArray(body?.schools) ? body.schools : [];
  const programs = Array.isArray(body?.programs) ? body.programs : [];
  if (districts.length + schools.length + programs.length === 0) {
    return NextResponse.json(
      { error: "body must include a non-empty `districts`, `schools` or `programs` array" },
      { status: 400 }
    );
  }

  try {
    const supabase = createServerClient();
    const upserted = {
      districts: await upsertBatches(supabase, "districts", districts, "sd"),
      schools: await upsertBatches(supabase, "schools", schools, "id"),
      programs: await upsertBatches(supabase, "programs", programs, "id"),
    };
    return NextResponse.json({ upserted });
  } catch (err) {
    return serverError("POST upsert", err);
  }
}
