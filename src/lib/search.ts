import { creditOptions, formatSubject } from "./display";
import { requirementsFor } from "./requirements";

export interface Filters {
  query: string;
  grades: string[];
  categories: string[];
  languages: string[];
  subjects: string[];
  credits: string[];
  /** Requirement ids, see requirements.ts. */
  requirements: string[];
}

export const emptyFilters: Filters = {
  query: "",
  grades: [],
  categories: [],
  languages: [],
  subjects: [],
  credits: [],
  requirements: [],
};

/** True when two Filters select the same values, ignoring array order. */
export function filtersEqual(a: Filters, b: Filters): boolean {
  const sameSet = (x: string[], y: string[]) => x.length === y.length && x.every((v) => y.includes(v));
  return (
    a.query === b.query &&
    sameSet(a.grades, b.grades) &&
    sameSet(a.categories, b.categories) &&
    sameSet(a.languages, b.languages) &&
    sameSet(a.subjects, b.subjects) &&
    sameSet(a.credits, b.credits) &&
    sameSet(a.requirements, b.requirements)
  );
}

/** College, AP, IB, music exams and so on: most of the list, but not what most people look for first. */
export const EXTERNAL_CATEGORY = "External Credential";

interface Searchable {
  code: string;
  grade: string;
  title: string;
  credits: string | null;
  category: string;
  language: string;
  subject: string | null;
  subCategory?: string | null;
  gradRequirement?: string | null;
}

/** Drops case, accents, periods and apostrophes, so "francais" finds "Français" and "bc" finds "B.C.". */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[\p{M}.'’]/gu, "").toLowerCase();
}

/** Splits a query into the words that must all match. "grade" is implied by the number beside it. */
export function queryTokens(query: string): string[] {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  return words.length > 1 ? words.filter((w) => w !== "grade") : words;
}

// Short names that hide inside other words ("ap" in "Capilano"), so they must match a whole word.
const WHOLE_WORDS = new Set(["ap", "ib"]);

// Courses are immutable once loaded, so each one is normalized only once.
const haystacks = new WeakMap<Searchable, { title: string; code: string; all: string }>();

function haystackOf(c: Searchable) {
  let h = haystacks.get(c);
  if (!h) {
    const title = normalizeText(c.title);
    const code = normalizeText(c.code);
    h = { title, code, all: `${title}\n${code}\n${normalizeText(formatSubject(c.subject ?? ""))}\n${normalizeText(formatSubject(c.subCategory ?? ""))}` };
    haystacks.set(c, h);
  }
  return h;
}

export function filterCourses<T extends Searchable>(courses: T[], filters: Filters): T[] {
  const tokens = queryTokens(filters.query);

  return courses.filter((c) => {
    if (tokens.length) {
      const { title, code, all } = haystackOf(c);
      // Course codes are long numbers, so a short number only counts there as a prefix.
      const matches = (t: string) =>
        WHOLE_WORDS.has(t) ? title.split(/[^\p{L}\p{N}]+/u).includes(t) :
        /^\d{1,2}$/.test(t) ? t === c.grade || title.includes(t) || code.startsWith(t) : all.includes(t);
      if (!tokens.every(matches)) return false;
    }
    if (filters.grades.length && !filters.grades.includes(c.grade)) return false;
    if (filters.categories.length && !filters.categories.includes(c.category)) return false;
    if (filters.languages.length && !filters.languages.includes(c.language)) return false;
    if (filters.subjects.length && !filters.subjects.includes(c.subject ?? "")) return false;
    if (filters.credits.length && !creditOptions(c.credits).some((n) => filters.credits.includes(String(n)))) return false;
    if (filters.requirements.length && !requirementsFor(c.gradRequirement).some((r) => filters.requirements.includes(r.id))) return false;
    return true;
  });
}

export const SORT_KEYS = ["best", "title", "grade", "code"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** 0 is the strongest match: title starts with the query, then title contains it, then code, then the rest. */
function matchRank(c: Searchable, phrase: string, tokens: string[]): number {
  const { title, code } = haystackOf(c);
  if (title.startsWith(phrase)) return 0;
  if (title.startsWith(tokens[0]) && tokens.every((t) => title.includes(t))) return 1;
  if (tokens.every((t) => title.includes(t))) return 2;
  if (code.startsWith(phrase)) return 3;
  return 4;
}

// Most of the list is external credentials, so standard school courses lead when all else is equal.
const CATEGORY_ORDER = ["Ministry", "Board Authority Authorized"];
function categoryRank(c: Searchable): number {
  const i = CATEGORY_ORDER.indexOf(c.category);
  return i === -1 ? CATEGORY_ORDER.length : i;
}

// Many courses exist in both languages ("Mathematics 11", "Mathématiques 11"). A short search matches
// both, so list the English one first. A French search word still only finds French courses.
function languageRank(c: Searchable): number {
  return c.language === "English" ? 0 : 1;
}

/** Returns a sorted copy. "best" ranks by query match, then standard school courses, then English, then title. */
export function sortCourses<T extends Searchable>(courses: T[], sort: SortKey, query = ""): T[] {
  const byTitle = (a: T, b: T) => collator.compare(a.title, b.title) || collator.compare(a.code, b.code);
  const tokens = queryTokens(query);

  if (sort === "code") return [...courses].sort((a, b) => collator.compare(a.code, b.code) || byTitle(a, b));
  if (sort === "grade") return [...courses].sort((a, b) => collator.compare(a.grade, b.grade) || byTitle(a, b));
  if (sort === "best") {
    const phrase = normalizeText(query).trim();
    // Title matches of any kind share a tier, so a school course beats an AP or IB one with the same words.
    const tier = (c: T) => (tokens.length ? matchRank(c, phrase, tokens) : 0);
    const keys = new Map(courses.map((c) => {
      const rank = tier(c);
      return [c, [rank <= 2 ? 0 : 1, categoryRank(c), languageRank(c), rank]] as const;
    }));
    return [...courses].sort((a, b) => {
      const [x, y] = [keys.get(a)!, keys.get(b)!];
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3] || byTitle(a, b);
    });
  }
  return [...courses].sort(byTitle);
}

/** Splits text into runs, flagging the parts that match a query word (accent-insensitive). */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const tokens = queryTokens(query);
  const chars = [...text];
  const hit = new Array<boolean>(chars.length).fill(false);

  // Normalizing can change string length, so map each normalized position back to its character.
  let normalized = "";
  const source: number[] = [];
  chars.forEach((ch, i) => {
    const n = normalizeText(ch);
    for (let k = 0; k < n.length; k++) source.push(i);
    normalized += n;
  });
  for (const t of tokens) {
    for (let at = normalized.indexOf(t); at !== -1; at = normalized.indexOf(t, at + t.length)) {
      for (let k = at; k < at + t.length; k++) hit[source[k]] = true;
    }
  }

  const parts: { text: string; match: boolean }[] = [];
  chars.forEach((ch, i) => {
    const last = parts[parts.length - 1];
    if (last && last.match === hit[i]) last.text += ch;
    else parts.push({ text: ch, match: hit[i] });
  });
  return parts;
}

const PARAM_KEYS = {
  grades: "grade",
  categories: "category",
  languages: "language",
  subjects: "subject",
  credits: "credits",
  requirements: "requirement",
} as const;

/** Reads filters from a URL query string. Values with no matching course simply return no results. */
export function filtersFromParams(params: URLSearchParams): Filters {
  const list = (key: string) => [...new Set(params.getAll(key).filter(Boolean))];
  return {
    query: params.get("q") ?? "",
    grades: list(PARAM_KEYS.grades),
    categories: list(PARAM_KEYS.categories),
    languages: list(PARAM_KEYS.languages),
    subjects: list(PARAM_KEYS.subjects),
    credits: list(PARAM_KEYS.credits),
    requirements: list(PARAM_KEYS.requirements),
  };
}

export function sortFromParams(params: URLSearchParams): SortKey {
  return SORT_KEYS.find((k) => k === params.get("sort")) ?? "best";
}

/** Writes filters and sort onto a copy of `base`, leaving unrelated params alone. */
export function filtersToParams(filters: Filters, sort: SortKey, base = new URLSearchParams()): URLSearchParams {
  const params = new URLSearchParams(base);
  params.delete("q");
  params.delete("sort");
  if (filters.query.trim()) params.set("q", filters.query.trim());
  for (const [field, key] of Object.entries(PARAM_KEYS) as [keyof typeof PARAM_KEYS, string][]) {
    params.delete(key);
    for (const v of filters[field]) params.append(key, v);
  }
  if (sort !== "best") params.set("sort", sort);
  return params;
}

export function getFilterOptions<T extends Searchable>(courses: T[]) {
  const count = (arr: (string | null)[]) => {
    const map = new Map<string, number>();
    for (const v of arr) {
      if (v) map.set(v, (map.get(v) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value));
  };

  return {
    grades: count(courses.map((c) => c.grade)),
    categories: count(courses.map((c) => c.category)),
    languages: count(courses.map((c) => c.language)),
    subjects: count(courses.map((c) => c.subject)),
    credits: count(courses.flatMap((c) => creditOptions(c.credits).map(String))),
    requirements: count(courses.flatMap((c) => requirementsFor(c.gradRequirement).map((r) => r.id))),
  };
}
