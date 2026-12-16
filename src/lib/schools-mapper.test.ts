import { describe, it, expect } from "vitest";
import { researchToPayload, slugify, toSchoolsResponse, type ResearchFile } from "./schools-mapper";
import type { DistrictRow, ProgramRow, SchoolRow } from "./school-types";

function programRow(overrides: Partial<ProgramRow>): ProgramRow {
  return {
    id: "p1", district_sd: "SD35", school_id: null, type: "AP", name: "Advanced Placement",
    details: null, status: "offered", source: "https://example.org", also_source: null,
    schools: [], ...overrides,
  };
}

describe("slugify", () => {
  it("lowercases, strips accents and collapses punctuation", () => {
    expect(slugify("École Alpha Secondary (EAS)")).toBe("ecole-alpha-secondary-eas");
    expect(slugify("  --A & B--  ")).toBe("a-b");
  });
});

describe("toSchoolsResponse", () => {
  const districts: DistrictRow[] = [
    { sd: "SD41", name: "Burnaby", retrieved_on: "2026-12-15" },
    { sd: "SD35", name: "Langley", retrieved_on: null },
  ];
  const schools: SchoolRow[] = [
    { id: "s2", district_sd: "SD35", name: "Walnut Grove", url: null, grades: null, address: null, notes: null },
    { id: "s1", district_sd: "SD35", name: "Brookswood", url: "https://b", grades: "8-12", address: null, notes: null },
    { id: "s3", district_sd: "SD41", name: "Moscrop", url: null, grades: null, address: null, notes: null },
  ];

  it("nests schools under districts and programs under schools, sorted by name", () => {
    const programs = [
      programRow({ id: "p1", school_id: "s1", also_source: "https://old" }),
      programRow({ id: "p2", school_id: "s3", type: "French Immersion", name: "FI" }),
    ];
    const out = toSchoolsResponse(districts, schools, programs);
    expect(out.districts.map((d) => d.name)).toEqual(["Burnaby", "Langley"]);
    const langley = out.districts[1];
    expect(langley.schools.map((s) => s.name)).toEqual(["Brookswood", "Walnut Grove"]);
    expect(langley.schools[0].programs).toEqual([
      {
        id: "p1", type: "AP", name: "Advanced Placement", details: null, status: "offered",
        source: "https://example.org", alsoSource: "https://old", schools: [],
      },
    ]);
    expect(langley.schools[1].programs).toEqual([]);
    expect(out.districts[0].schools[0].programs[0].type).toBe("French Immersion");
  });

  it("puts programs with no school_id on the district", () => {
    const programs = [
      programRow({ id: "d1", school_id: null, type: "Trades", name: "YTIT", schools: ["Brookswood"] }),
    ];
    const langley = toSchoolsResponse(districts, schools, programs).districts[1];
    expect(langley.programs).toHaveLength(1);
    expect(langley.programs[0].schools).toEqual(["Brookswood"]);
    expect(langley.schools.every((s) => s.programs.length === 0)).toBe(true);
  });

  it("defaults a null schools array to []", () => {
    const programs = [programRow({ schools: null as unknown as string[] })];
    expect(toSchoolsResponse(districts, schools, programs).districts[1].programs[0].schools).toEqual([]);
  });
});

describe("researchToPayload", () => {
  const file: ResearchFile = {
    district: "Langley",
    sd: "SD35",
    retrieved: "2026-12-15",
    schools: [
      {
        name: "Walnut Grove Secondary",
        url: "https://wg",
        note: "a note",
        programs: [
          { type: "AP", name: "Advanced Placement", details: "AP Calculus", status: "offered", source: "https://src" },
          { type: "AP", name: "Advanced Placement", details: "dupe name", source: "https://src2", also_source: "https://old" },
        ],
      },
      { name: "Walnut Grove Secondary", url: "", programs: [] },
    ],
    district_programs: [
      { type: "Trades", name: "Youth Train in Trades", details: "", status: "offered", source: "https://d", schools: ["A", "B"] },
    ],
  };

  it("builds districts, schools and programs with stable, unique ids", () => {
    const out = researchToPayload([file]);
    expect(out.districts).toEqual([{ sd: "SD35", name: "Langley", retrieved_on: "2026-12-15" }]);
    expect(out.schools.map((s) => s.id)).toEqual([
      "sd35-walnut-grove-secondary",
      "sd35-walnut-grove-secondary-2",
    ]);
    expect(out.schools[0]).toMatchObject({ url: "https://wg", notes: "a note" });
    expect(out.schools[1].url).toBeNull();
    expect(out.programs.map((p) => p.id)).toEqual([
      "sd35-walnut-grove-secondary-ap-advanced-placement",
      "sd35-walnut-grove-secondary-ap-advanced-placement-2",
      "sd35-district-trades-youth-train-in-trades",
    ]);
  });

  it("defaults status to offered, maps empty details to null and keeps district school lists", () => {
    const out = researchToPayload([file]);
    expect(out.programs[1]).toMatchObject({ status: "offered", also_source: "https://old" });
    expect(out.programs[2]).toMatchObject({ school_id: null, details: null, schools: ["A", "B"] });
  });

  it("caps long program-name slugs", () => {
    const long = { ...file, schools: [], district_programs: [
      { type: "Other", name: "x ".repeat(100), source: "s" },
    ] };
    const id = researchToPayload([long]).programs[0].id;
    expect(id.length).toBeLessThanOrEqual("sd35-district-other-".length + 60);
    expect(id.endsWith("-")).toBe(false);
  });

  it("throws on an unknown type or status", () => {
    const badType = { ...file, district_programs: [{ type: "Nope", name: "n", source: "s" }] };
    expect(() => researchToPayload([badType])).toThrow(/Unknown program type/);
    const badStatus = { ...file, district_programs: [{ type: "AP", name: "n", status: "maybe", source: "s" }] };
    expect(() => researchToPayload([badStatus])).toThrow(/Unknown program status/);
  });
});
