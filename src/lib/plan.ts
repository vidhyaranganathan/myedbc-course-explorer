// A student's own list of courses, and how it measures up to the graduation requirements.
// Pure functions only. See use-plan.ts for where it is stored.

import { REQUIREMENTS, requirementsFor, type Requirement } from "./requirements";
import { creditOptions } from "./display";
import type { CourseListItem } from "./types";

export const CREDITS_TO_GRADUATE = 80;
export const ELECTIVE_CREDITS = 28;
export const GRADE_12_CREDITS = 16;

export const ASSESSMENTS = [
  { id: "numeracy-10", label: "Grade 10 Numeracy Assessment" },
  { id: "literacy-10", label: "Grade 10 Literacy Assessment" },
  { id: "literacy-12", label: "Grade 12 Literacy Assessment" },
] as const;

export type PlanStatus = "done" | "planned";

/** A snapshot of the course, so the plan works without downloading the full course list. */
export interface PlanEntry {
  id: string;
  /** null for a course the student typed in themselves. */
  code: string | null;
  title: string;
  grade: string;
  credits: number;
  creditOptions: number[];
  gradRequirement: string | null;
  status: PlanStatus;
}

export interface Plan {
  entries: PlanEntry[];
  /** Ids of the ASSESSMENTS already written. */
  assessments: string[];
}

export const emptyPlan: Plan = { entries: [], assessments: [] };

export function courseEntryId(course: Pick<CourseListItem, "code" | "grade">): string {
  return `${course.code}-${course.grade}`;
}

export function entryFromCourse(course: CourseListItem): PlanEntry {
  const options = creditOptions(course.credits);
  return {
    id: courseEntryId(course),
    code: course.code,
    title: course.title,
    grade: course.grade,
    credits: options.includes(4) ? 4 : Math.max(0, ...options),
    creditOptions: options,
    gradRequirement: course.gradRequirement,
    status: "planned",
  };
}

export interface Progress {
  done: number;
  planned: number;
}

export interface RequirementProgress extends Progress {
  requirement: Requirement;
  entries: PlanEntry[];
}

export interface PlanProgress {
  total: Progress;
  grade12: Progress;
  electives: Progress;
  requirements: RequirementProgress[];
  assessmentsDone: number;
  /** Every rule met by courses marked done. */
  complete: boolean;
}

/**
 * Decides which requirement each course's credits go to, so that as many as possible are used.
 * Returns, for each entry, the credits it gives to each requirement id (overlapping ones aside).
 *
 * A course that fits two requirements may have to move to its other one to make room for a later
 * course, so this looks for a chain of such moves (the augmenting path method for maximum flow).
 * A move never takes credits away from an earlier entry, only shifts them.
 */
function matchCredits(entries: PlanEntry[]): Map<string, number>[] {
  const matched = entries.map(() => new Map<string, number>());
  const options = entries.map((e) => requirementsFor(e.gradRequirement).filter((r) => !r.overlaps));

  /** Places up to `amount` of entry `i`'s credits, and returns how many it placed. */
  function place(i: number, amount: number, tried: Set<string>): number {
    for (const { id, credits } of options[i]) {
      if (tried.has(id)) continue;
      tried.add(id);
      let room = credits - matched.reduce((sum, m) => sum + (m.get(id) ?? 0), 0);
      for (let other = 0; room <= 0 && other < entries.length; other++) {
        const held = matched[other].get(id) ?? 0;
        if (other === i || held <= 0) continue;
        room = place(other, Math.min(amount, held), tried);
        if (room > 0) matched[other].set(id, held - room);
      }
      if (room > 0) {
        const placed = Math.min(amount, room);
        matched[i].set(id, (matched[i].get(id) ?? 0) + placed);
        return placed;
      }
    }
    return 0;
  }

  entries.forEach((entry, i) => {
    let left = entry.credits;
    while (left > 0) {
      const placed = place(i, left, new Set());
      if (placed <= 0) break;
      left -= placed;
    }
  });
  return matched;
}

export function evaluatePlan(plan: Plan): PlanProgress {
  const requirements: RequirementProgress[] = REQUIREMENTS.map((requirement) => ({ requirement, done: 0, planned: 0, entries: [] }));
  const total: Progress = { done: 0, planned: 0 };
  const grade12: Progress = { done: 0, planned: 0 };
  const electives: Progress = { done: 0, planned: 0 };

  // Finished courses claim a requirement before planned ones. Sorting by id as well keeps the answer
  // the same whatever order courses were added in.
  const entries = [...plan.entries].sort(
    (a, b) => Number(a.status === "planned") - Number(b.status === "planned") || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  const matched = matchCredits(entries);

  entries.forEach((entry, i) => {
    const { status, credits } = entry;
    total[status] += credits;
    if (entry.grade === "12") grade12[status] += credits;

    let left = credits;
    for (const row of requirements) {
      const { requirement } = row;
      let used = matched[i].get(requirement.id) ?? 0;
      if (requirement.overlaps && requirementsFor(entry.gradRequirement).includes(requirement)) {
        used = Math.min(credits, requirement.credits - row.done - row.planned);
      }
      if (used <= 0) continue;
      row[status] += used;
      row.entries.push(entry);
      if (!requirement.overlaps) left -= used;
    }
    // Once a requirement is met, extra courses in that area count as electives.
    electives[status] += left;
  });

  const assessmentsDone = ASSESSMENTS.filter((a) => plan.assessments.includes(a.id)).length;
  return {
    total,
    grade12,
    electives,
    requirements,
    assessmentsDone,
    complete:
      total.done >= CREDITS_TO_GRADUATE &&
      grade12.done >= GRADE_12_CREDITS &&
      electives.done >= ELECTIVE_CREDITS &&
      assessmentsDone === ASSESSMENTS.length &&
      requirements.every((r) => r.done >= r.requirement.credits),
  };
}

function parseEntry(v: unknown): PlanEntry | null {
  if (typeof v !== "object" || v === null) return null;
  const e = v as Record<string, unknown>;
  if (typeof e.id !== "string" || typeof e.title !== "string" || typeof e.grade !== "string") return null;
  if (typeof e.credits !== "number" || !Number.isFinite(e.credits) || e.credits < 0) return null;
  return {
    id: e.id,
    code: typeof e.code === "string" ? e.code : null,
    title: e.title,
    grade: e.grade,
    credits: e.credits,
    creditOptions: Array.isArray(e.creditOptions) ? e.creditOptions.filter((n): n is number => typeof n === "number") : [],
    gradRequirement: typeof e.gradRequirement === "string" ? e.gradRequirement : null,
    status: e.status === "done" ? "done" : "planned",
  };
}

/** Reads a stored plan, dropping anything malformed. */
export function parsePlan(json: string | null): Plan {
  try {
    const raw = JSON.parse(json ?? "null") as Record<string, unknown> | null;
    if (!raw || !Array.isArray(raw.entries)) return emptyPlan;
    return {
      entries: raw.entries.map(parseEntry).filter((e): e is PlanEntry => e !== null),
      assessments: Array.isArray(raw.assessments) ? raw.assessments.filter((a): a is string => typeof a === "string") : [],
    };
  } catch {
    return emptyPlan;
  }
}
