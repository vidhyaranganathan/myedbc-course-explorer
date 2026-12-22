import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { ASSESSMENTS, evaluatePlan, type PlanEntry, type PlanProgress, type PlanStatus } from "./plan";
import { REQUIREMENTS, requirementsFor } from "./requirements";

// Rules that must hold for any list of courses, checked on random ones. If one fails, fast-check prints
// the smallest failing list and a seed to replay it.

const CORE = REQUIREMENTS.filter((r) => !r.overlaps);
const OVERLAPS = REQUIREMENTS.filter((r) => r.overlaps);

/** Few core requirements to pick from means more courses competing for the same one. */
function courseLists(core = CORE, maxLength = 30) {
  const course = fc.record({
    title: fc.constant("Course"),
    grade: fc.constantFrom("10", "11", "12"),
    credits: fc.integer({ min: 0, max: 4 }),
    status: fc.constantFrom<PlanStatus>("done", "planned"),
    core: fc.subarray(core, { maxLength: 3 }),
    overlap: fc.boolean(),
  });
  return fc.array(course, { maxLength }).map((list) =>
    list.map(({ core, overlap, ...c }, i): PlanEntry => ({
      ...c,
      id: `c${i}`,
      code: `c${i}`,
      creditOptions: [],
      gradRequirement: [...core, ...(overlap ? OVERLAPS : [])].map((r) => r.tag).concat("Elective").join(","),
    }))
  );
}

const evaluate = (entries: PlanEntry[]) => evaluatePlan({ entries, assessments: ASSESSMENTS.map((a) => a.id) });
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
const coreRows = (p: PlanProgress) => p.requirements.filter((r) => !r.requirement.overlaps);
const coreDone = (p: PlanProgress) => sum(coreRows(p).map((r) => r.done));
const coreFilled = (p: PlanProgress) => sum(coreRows(p).map((r) => r.done + r.planned));

/**
 * The most core credits any matching could reach, worked out without matching anything (max-flow
 * min-cut): for every group of requirements, credits are capped by the group's own limits plus
 * every course that can go somewhere outside the group.
 */
function mostPossible(entries: PlanEntry[], core: typeof CORE) {
  const caps = Array.from({ length: 2 ** core.length }, (_, bits) => {
    const group = core.filter((_, i) => bits & (1 << i));
    const outside = entries.filter((e) => requirementsFor(e.gradRequirement).some((r) => !r.overlaps && !group.includes(r)));
    return sum(group.map((r) => r.credits)) + sum(outside.map((e) => e.credits));
  });
  return Math.min(...caps);
}

describe("evaluatePlan, for any list of courses", () => {
  it("never loses credits or counts them twice", async () => {
    await fc.assert(fc.property(courseLists(), (entries) => {
      const p = evaluate(entries);
      for (const status of ["done", "planned"] as const) {
        const credits = sum(entries.filter((e) => e.status === status).map((e) => e.credits));
        expect(p.total[status]).toBe(credits);
        expect(p.electives[status] + sum(coreRows(p).map((r) => r[status]))).toBe(credits);
      }
    }));
  });

  it("never fills a requirement past its limit, or with a course that does not count for it", async () => {
    await fc.assert(fc.property(courseLists(), (entries) => {
      for (const { requirement, done, planned, entries: used } of evaluate(entries).requirements) {
        expect(Math.min(done, planned)).toBeGreaterThanOrEqual(0);
        expect(done + planned).toBeLessThanOrEqual(requirement.credits);
        expect(new Set(used).size).toBe(used.length);
        expect(used.every((e) => requirementsFor(e.gradRequirement).includes(requirement))).toBe(true);
        expect(sum(used.map((e) => e.credits))).toBeGreaterThanOrEqual(done + planned);
      }
    }));
  });

  it("gives the same answer whatever order courses were added in", async () => {
    const reordered = courseLists(CORE.slice(0, 4), 10).chain((entries) =>
      fc.tuple(fc.constant(entries), fc.shuffledSubarray(entries, { minLength: entries.length }))
    );
    await fc.assert(fc.property(reordered, ([entries, shuffled]) => {
      expect(evaluate(shuffled)).toEqual(evaluate(entries));
    }));
  });

  it("finds the best match, so it never asks for credits the list already covers", async () => {
    const core = CORE.slice(0, 4);
    await fc.assert(fc.property(courseLists(core, 10), (entries) => {
      const p = evaluate(entries);
      expect(coreDone(p)).toBe(mostPossible(entries.filter((e) => e.status === "done"), core));
      expect(coreFilled(p)).toBe(mostPossible(entries, core));
    }));
  });

  it("never goes backwards when a course is added", async () => {
    await fc.assert(fc.property(courseLists(CORE.slice(0, 4), 10).filter((l) => l.length > 0), (entries) => {
      const before = evaluate(entries.slice(0, -1));
      const after = evaluate(entries);
      for (const key of ["total", "grade12", "electives"] as const) {
        expect(after[key].done).toBeGreaterThanOrEqual(before[key].done);
      }
      expect(coreDone(after)).toBeGreaterThanOrEqual(coreDone(before));
      expect(coreFilled(after)).toBeGreaterThanOrEqual(coreFilled(before));
    }));
  });

  it("never counts a planned course as done", async () => {
    await fc.assert(fc.property(courseLists(), (entries) => {
      const all = evaluate(entries);
      const doneOnly = evaluate(entries.filter((e) => e.status === "done"));
      expect([all.total.done, all.grade12.done, all.electives.done, coreDone(all), all.complete]).toEqual(
        [doneOnly.total.done, doneOnly.grade12.done, doneOnly.electives.done, coreDone(doneOnly), doneOnly.complete]
      );
    }));
  });
});
