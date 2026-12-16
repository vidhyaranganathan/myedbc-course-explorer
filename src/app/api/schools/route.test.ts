import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase-server", () => ({ createServerClient: vi.fn() }));

import { createServerClient } from "@/lib/supabase-server";
import { GET, POST } from "./route";

type Result = { data?: unknown; error: { message: string } | null; count?: number };
type UpsertCall = { table: string; rows: unknown[]; options: { onConflict?: string } };

interface Builder {
  select: () => Builder;
  order: () => Builder;
  range: () => Builder;
  upsert: (rows: unknown[], options: { onConflict?: string }) => Promise<Result>;
  then: (res: (v: Result) => unknown, rej?: (e: unknown) => unknown) => Promise<unknown>;
}

// A table's value may be a single Result, or an array consumed one per terminal call.
function mockSupabase(
  byTable: Record<string, Result | Result[]>,
  upsertCalls?: UpsertCall[]
): SupabaseClient {
  const counters: Record<string, number> = {};
  const make = (table: string): Builder => {
    const spec = byTable[table] ?? { data: [], error: null };
    const next = (): Result => {
      if (!Array.isArray(spec)) return spec;
      const i = counters[table] ?? 0;
      counters[table] = i + 1;
      return spec[Math.min(i, spec.length - 1)];
    };
    const builder: Builder = {
      select: () => builder,
      order: () => builder,
      range: () => builder,
      upsert: (rows, options) => {
        upsertCalls?.push({ table, rows, options });
        return Promise.resolve(next());
      },
      then: (res, rej) => Promise.resolve(next()).then(res, rej),
    };
    return builder;
  };
  return { from: (table: string) => make(table) } as unknown as SupabaseClient;
}

function setClient(byTable: Record<string, Result | Result[]>, upsertCalls?: UpsertCall[]) {
  vi.mocked(createServerClient).mockReturnValue(mockSupabase(byTable, upsertCalls));
}

const SECRET = "test-secret";

beforeEach(() => {
  process.env.API_WRITE_SECRET = SECRET;
});

afterEach(() => {
  vi.clearAllMocks();
  delete process.env.API_WRITE_SECRET;
});

describe("GET /api/schools", () => {
  it("returns districts nested with schools and programs", async () => {
    setClient({
      districts: { data: [{ sd: "SD35", name: "Langley", retrieved_on: "2026-12-15" }], error: null },
      schools: {
        data: [{ id: "s1", district_sd: "SD35", name: "Walnut Grove", url: null, grades: null, address: null, notes: null }],
        error: null,
      },
      programs: {
        data: [{
          id: "p1", district_sd: "SD35", school_id: "s1", type: "IB", name: "IB Diploma",
          details: null, status: "offered", source: "https://src", also_source: null, schools: [],
        }],
        error: null,
      },
    });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage");
    const body = await res.json();
    expect(body.districts).toHaveLength(1);
    expect(body.districts[0]).toMatchObject({ sd: "SD35", name: "Langley", retrievedOn: "2026-12-15", programs: [] });
    expect(body.districts[0].schools[0].programs[0]).toMatchObject({ id: "p1", type: "IB", alsoSource: null });
  });

  it("returns a generic 500 (no DB internals) when any table errors", async () => {
    setClient({ programs: { data: null, error: { message: "relation programs does not exist" } } });
    const res = await GET();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "internal server error" });
  });

  it("pages past the 1000-row PostgREST cap", async () => {
    const row = (i: number) => ({
      id: `p${i}`, district_sd: "SD35", school_id: null, type: "Other", name: `P${i}`,
      details: null, status: "offered", source: "s", also_source: null, schools: [],
    });
    setClient({
      districts: { data: [{ sd: "SD35", name: "Langley", retrieved_on: null }], error: null },
      programs: [
        { data: Array.from({ length: 1000 }, (_, i) => row(i)), error: null },
        { data: [row(1000)], error: null },
      ],
    });
    const body = await (await GET()).json();
    expect(body.districts[0].programs).toHaveLength(1001);
  });
});

function postReq(body: string, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/schools", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

describe("POST /api/schools", () => {
  const payload = {
    districts: [{ sd: "SD35", name: "Langley", retrieved_on: null }],
    schools: [{ id: "s1", district_sd: "SD35", name: "WG" }],
    programs: [{ id: "p1", district_sd: "SD35", school_id: "s1", type: "AP", name: "AP", status: "offered", source: "s" }],
  };

  it("returns 401 with no or wrong secret", async () => {
    expect((await POST(postReq(JSON.stringify(payload)))).status).toBe(401);
    expect((await POST(postReq(JSON.stringify(payload), { "x-api-key": "nope" }))).status).toBe(401);
  });

  it("returns 400 on invalid JSON", async () => {
    expect((await POST(postReq("not json", { "x-api-key": SECRET }))).status).toBe(400);
  });

  it("returns 400 when every array is missing or empty", async () => {
    const res = await POST(postReq(JSON.stringify({ districts: [], foo: 1 }), { "x-api-key": SECRET }));
    expect(res.status).toBe(400);
  });

  it("upserts parent-first with the right conflict keys and returns counts", async () => {
    const calls: UpsertCall[] = [];
    setClient({ districts: { error: null }, schools: { error: null }, programs: { error: null } }, calls);
    const res = await POST(postReq(JSON.stringify(payload), { "x-api-key": SECRET }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ upserted: { districts: 1, schools: 1, programs: 1 } });
    expect(calls.map((c) => [c.table, c.options.onConflict])).toEqual([
      ["districts", "sd"],
      ["schools", "id"],
      ["programs", "id"],
    ]);
  });

  it("returns a generic 500 when an upsert errors", async () => {
    setClient({ districts: { error: { message: "violates foreign key constraint" } } });
    const res = await POST(postReq(JSON.stringify(payload), { "x-api-key": SECRET }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "internal server error" });
  });
});
