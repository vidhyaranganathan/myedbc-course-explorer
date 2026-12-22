import { describe, it, expect } from "vitest";
import { emptyPlan, entryFromCourse, evaluatePlan, parsePlan, type Plan, type PlanEntry } from "./plan";

let n = 0;
function entry(gradRequirement: string | null, change: Partial<PlanEntry> = {}): PlanEntry {
  n += 1;
  return { id: `c${n}`, code: `c${n}`, title: `Course ${n}`, grade: "10", credits: 4, creditOptions: [4], gradRequirement, status: "done", ...change };
}
const evaluate = (...entries: PlanEntry[]) => evaluatePlan({ ...emptyPlan, entries });
const row = (p: ReturnType<typeof evaluatePlan>, id: string) => p.requirements.find((r) => r.requirement.id === id)!;

const REQUIRED = [
  ["Language Arts 10,Elective", "10"], ["Language Arts 11,Elective", "11"], ["Language Arts 12,Indigenous-focused 10, 11 or 12,Elective", "12"],
  ["Mathematics 10,Elective", "10"], ["Mathematics 11 or 12,Elective", "11"], ["Science 10,Elective", "10"], ["Science 11 or 12,Elective", "11"],
  ["Social Studies 10,Elective", "10"], ["Social Studies 11 or 12,Elective", "11"], ["Physical and Health Education 10,Elective", "10"],
  ["Arts Educ/Applied Design, Skills, and Technologies,Elective", "10"], ["Career Life Education,Elective", "10"], ["Career Life Connections,Elective", "12"],
];

describe("evaluatePlan", () => {
  it("fills a requirement, then counts extra courses in that area as electives", () => {
    const p = evaluate(entry("Science 11 or 12,Elective"), entry("Science 11 or 12,Elective"));
    expect(row(p, "science-11-12").done).toBe(4);
    expect(p.electives.done).toBe(4);
    expect(p.total.done).toBe(8);
  });

  it("adds up two 2-credit courses", () => {
    const p = evaluate(entry("Language Arts 10,Elective", { credits: 2 }), entry("Language Arts 10,Elective", { credits: 2 }));
    expect(row(p, "language-arts-10").done).toBe(4);
    expect(p.electives.done).toBe(0);
  });

  it("lets one course meet Language Arts and Indigenous-focused without counting its credits twice", () => {
    const p = evaluate(entry("Language Arts 12,Indigenous-focused 10, 11 or 12,Elective", { grade: "12" }));
    expect(row(p, "language-arts-12").done).toBe(4);
    expect(row(p, "indigenous-focused").done).toBe(4);
    expect(p.total.done).toBe(4);
    expect(p.electives.done).toBe(0);
  });

  it("counts a stand-alone Indigenous-focused course as an elective too", () => {
    const p = evaluate(entry("Indigenous-focused 10, 11 or 12,Elective"));
    expect(row(p, "indigenous-focused").done).toBe(4);
    expect(p.electives.done).toBe(4);
  });

  it("lets a finished course claim a requirement before a planned one", () => {
    const p = evaluate(entry("Science 10,Elective", { status: "planned" }), entry("Science 10,Elective"));
    expect(row(p, "science-10")).toMatchObject({ done: 4, planned: 0 });
    expect(p.electives).toEqual({ done: 0, planned: 4 });
  });

  it("uses a flexible course for whichever requirement is still open", () => {
    const p = evaluate(
      entry("Arts Educ/Applied Design, Skills, and Technologies,Career Life Connections,Elective"),
      entry("Arts Educ/Applied Design, Skills, and Technologies,Elective")
    );
    expect(row(p, "arts-adst").done).toBe(4);
    expect(row(p, "career-life-connections").done).toBe(4);
  });

  it("moves a finished flexible course to make room for a planned one", () => {
    // "Train in Trades 12L" is tagged for both, and can be done before the arts course is.
    const p = evaluate(
      entry("Arts Educ/Applied Design, Skills, and Technologies,Career Life Connections,Elective"),
      entry("Arts Educ/Applied Design, Skills, and Technologies,Elective", { status: "planned" })
    );
    expect(row(p, "arts-adst")).toMatchObject({ done: 0, planned: 4 });
    expect(row(p, "career-life-connections")).toMatchObject({ done: 4, planned: 0 });
  });

  it("is complete only when every rule is met", () => {
    const required = REQUIRED.map(([req, grade]) => entry(req, { grade }));
    const electives = Array.from({ length: 7 }, (_, i) => entry("Elective", { grade: i < 2 ? "12" : "11" }));
    const full: Plan = { entries: [...required, ...electives], assessments: ["numeracy-10", "literacy-10", "literacy-12"] };
    const p = evaluatePlan(full);
    expect([p.total.done, p.electives.done, p.grade12.done]).toEqual([80, 28, 16]);
    expect(p.complete).toBe(true);
    expect(evaluatePlan({ ...full, assessments: ["numeracy-10"] }).complete).toBe(false);
    expect(evaluatePlan({ ...full, entries: full.entries.slice(1) }).complete).toBe(false);
    expect(evaluatePlan({ ...full, entries: full.entries.map((e, i) => (i === 0 ? { ...e, status: "planned" } : e)) }).complete).toBe(false);
    // Same credits, but short on Grade 12.
    expect(evaluatePlan({ ...full, entries: full.entries.map((e) => (e.gradRequirement === "Elective" ? { ...e, grade: "11" } : e)) }).complete).toBe(false);
  });
});

describe("entryFromCourse", () => {
  const course = { code: "X", grade: "12", title: "X", category: "Ministry", language: "English", subject: null, subCategory: null, gradRequirement: null, publishedDescription: null };
  it("starts with 4 credits when offered, or else the most available", () => {
    expect(entryFromCourse({ ...course, credits: "1,2,4" })).toMatchObject({ credits: 4, creditOptions: [1, 2, 4], status: "planned" });
    expect(entryFromCourse({ ...course, credits: "2,3" }).credits).toBe(3);
    expect(entryFromCourse({ ...course, credits: null }).credits).toBe(0);
  });
});

describe("parsePlan", () => {
  it("round-trips a plan", () => {
    const plan: Plan = { entries: [entry("Elective")], assessments: ["literacy-10"] };
    expect(parsePlan(JSON.stringify(plan))).toEqual(plan);
  });

  it("survives missing, broken or partly bad data", () => {
    expect(parsePlan(null)).toEqual(emptyPlan);
    expect(parsePlan("{oops")).toEqual(emptyPlan);
    expect(parsePlan('{"entries":"no"}')).toEqual(emptyPlan);
    const good = entry("Elective");
    expect(parsePlan(JSON.stringify({ entries: [good, { id: 1 }, null, { ...good, credits: "4" }] })).entries).toEqual([good]);
  });
});
