import { describe, it, expect } from "vitest";
import {
  filterCourses, getFilterOptions, filtersEqual, emptyFilters, sortCourses, highlightParts,
  filtersFromParams, filtersToParams, sortFromParams, type Filters,
} from "./search";

interface TestCourse {
  code: string;
  grade: string;
  title: string;
  credits: string | null;
  category: string;
  language: string;
  subject: string | null;
}

const courses: TestCourse[] = [
  { code: "MA10", grade: "10", title: "Mathematics 10", credits: "4", category: "Ministry", language: "English", subject: "Mathematics" },
  { code: "EN10", grade: "10", title: "English Language Arts 10", credits: "4", category: "Ministry", language: "English", subject: "English Language Arts" },
  { code: "SC11", grade: "11", title: "Science 11", credits: "4", category: "Ministry", language: "English", subject: "Sciences" },
  { code: "FR10", grade: "10", title: "Français langue première 10", credits: "4", category: "Ministry", language: "French", subject: "Languages" },
  { code: "BA12", grade: "12", title: "Business Education 12", credits: "4", category: "Board Authority Authorized", language: "English", subject: "Business" },
  { code: "AR09", grade: "09", title: "Art 9", credits: null, category: "Ministry", language: "English", subject: null },
];

describe("filterCourses", () => {
  it("returns all courses with empty filters", () => {
    const result = filterCourses(courses, emptyFilters);
    expect(result).toHaveLength(6);
  });

  it("filters by text query matching title", () => {
    const filters: Filters = { ...emptyFilters, query: "math" };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("MA10");
  });

  it("filters by text query matching code", () => {
    const filters: Filters = { ...emptyFilters, query: "EN10" };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("English Language Arts 10");
  });

  it("filters by text query matching subject", () => {
    const filters: Filters = { ...emptyFilters, query: "sciences" };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("SC11");
  });

  it("text query is case-insensitive", () => {
    const filters: Filters = { ...emptyFilters, query: "MATHEMATICS" };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
  });

  it("filters by a single selected grade", () => {
    const filters: Filters = { ...emptyFilters, grades: ["10"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(3);
    expect(result.every((c) => c.grade === "10")).toBe(true);
  });

  it("filters by multiple grades (OR match)", () => {
    const filters: Filters = { ...emptyFilters, grades: ["10", "11"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(4);
    expect(result.map((c) => c.code).sort()).toEqual(["EN10", "FR10", "MA10", "SC11"]);
  });

  it("filters by a single selected category", () => {
    const filters: Filters = { ...emptyFilters, categories: ["Board Authority Authorized"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("BA12");
  });

  it("filters by a single selected language", () => {
    const filters: Filters = { ...emptyFilters, languages: ["French"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("FR10");
  });

  it("filters by a single selected subject", () => {
    const filters: Filters = { ...emptyFilters, subjects: ["Mathematics"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
  });

  it("filters by multiple subjects (OR match)", () => {
    const filters: Filters = { ...emptyFilters, subjects: ["Mathematics", "Sciences"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(2);
    expect(result.map((c) => c.code).sort()).toEqual(["MA10", "SC11"]);
  });

  it("filters by a single selected credits value", () => {
    const filters: Filters = { ...emptyFilters, credits: ["4"], requirements: [] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(5);
  });

  it("combines multiple filters (AND across dimensions, OR within)", () => {
    const filters: Filters = { ...emptyFilters, grades: ["10"], languages: ["English"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(2);
    expect(result.map((c) => c.code).sort()).toEqual(["EN10", "MA10"]);
  });

  it("combines text query with chip filters", () => {
    const filters: Filters = { ...emptyFilters, query: "10", grades: ["10"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(3);
  });

  it("returns empty array when no courses match", () => {
    const filters: Filters = { ...emptyFilters, grades: ["08"] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(0);
  });

  it("handles course with null subject in query search", () => {
    const filters: Filters = { ...emptyFilters, query: "art 9" };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("AR09");
  });

  it("empty credits array matches all courses", () => {
    const filters: Filters = { ...emptyFilters, credits: [], requirements: [] };
    const result = filterCourses(courses, filters);
    expect(result).toHaveLength(6);
  });
});

describe("getFilterOptions", () => {
  it("extracts unique grades with counts", () => {
    const options = getFilterOptions(courses);
    expect(options.grades).toContainEqual({ value: "10", count: 3 });
    expect(options.grades).toContainEqual({ value: "11", count: 1 });
    expect(options.grades).toContainEqual({ value: "12", count: 1 });
    expect(options.grades).toContainEqual({ value: "09", count: 1 });
  });

  it("extracts unique categories with counts", () => {
    const options = getFilterOptions(courses);
    expect(options.categories).toContainEqual({ value: "Ministry", count: 5 });
    expect(options.categories).toContainEqual({ value: "Board Authority Authorized", count: 1 });
  });

  it("extracts unique languages with counts", () => {
    const options = getFilterOptions(courses);
    expect(options.languages).toContainEqual({ value: "English", count: 5 });
    expect(options.languages).toContainEqual({ value: "French", count: 1 });
  });

  it("extracts subjects excluding null values", () => {
    const options = getFilterOptions(courses);
    const subjectValues = options.subjects.map((s) => s.value);
    expect(subjectValues).not.toContain(null);
    expect(subjectValues).toContain("Mathematics");
    expect(options.subjects).toHaveLength(5);
  });

  it("extracts credits excluding null values", () => {
    const options = getFilterOptions(courses);
    expect(options.credits).toHaveLength(1);
    expect(options.credits[0]).toEqual({ value: "4", count: 5 });
  });

  it("sorts options alphabetically by value", () => {
    const options = getFilterOptions(courses);
    const subjectValues = options.subjects.map((s) => s.value);
    const sorted = [...subjectValues].sort();
    expect(subjectValues).toEqual(sorted);
  });

  it("returns empty arrays for empty input", () => {
    const options = getFilterOptions([]);
    expect(options.grades).toHaveLength(0);
    expect(options.categories).toHaveLength(0);
    expect(options.languages).toHaveLength(0);
    expect(options.subjects).toHaveLength(0);
    expect(options.credits).toHaveLength(0);
  });
});

describe("emptyFilters", () => {
  it("has empty string for query and empty arrays for all other filters", () => {
    expect(emptyFilters.query).toBe("");
    const { query: _q, ...arrays } = emptyFilters;
    expect(_q).toBe("");
    expect(Object.values(arrays).every((v) => Array.isArray(v) && v.length === 0)).toBe(true);
  });

  it("has all expected filter keys", () => {
    expect(Object.keys(emptyFilters).sort()).toEqual(
      ["categories", "credits", "grades", "languages", "query", "requirements", "subjects"]
    );
  });
});

describe("filtersEqual", () => {
  it("is true for two empty filters", () => {
    expect(filtersEqual(emptyFilters, emptyFilters)).toBe(true);
  });

  it("is true when array values match regardless of order", () => {
    const a: Filters = { ...emptyFilters, grades: ["10", "11"] };
    const b: Filters = { ...emptyFilters, grades: ["11", "10"] };
    expect(filtersEqual(a, b)).toBe(true);
  });

  it("is false when the query text differs", () => {
    const a: Filters = { ...emptyFilters, query: "math" };
    const b: Filters = { ...emptyFilters, query: "science" };
    expect(filtersEqual(a, b)).toBe(false);
  });

  it("is false when array lengths differ", () => {
    const a: Filters = { ...emptyFilters, grades: ["10"] };
    const b: Filters = { ...emptyFilters, grades: ["10", "11"] };
    expect(filtersEqual(a, b)).toBe(false);
  });

  it("is false when array values differ despite matching lengths", () => {
    const a: Filters = { ...emptyFilters, subjects: ["Mathematics"] };
    const b: Filters = { ...emptyFilters, subjects: ["Sciences"] };
    expect(filtersEqual(a, b)).toBe(false);
  });
});

describe("multi-word search", () => {
  const codes = (query: string) => filterCourses(courses, { ...emptyFilters, query }).map((c) => c.code);

  it("matches words separately, so a short form plus a grade works", () => {
    expect(codes("math 10")).toEqual(["MA10"]);
    expect(codes("grade 10 math")).toEqual(["MA10"]);
    expect(codes("arts english")).toEqual(["EN10"]);
  });

  it("requires every word to match", () => {
    expect(codes("math 12")).toEqual([]);
  });

  it("ignores accents and stray spaces", () => {
    expect(codes("  francais ")).toEqual(["FR10"]);
    expect(codes("   ")).toHaveLength(courses.length);
  });
});

describe("sortCourses", () => {
  it("puts title matches ahead of subject-only matches", () => {
    const base = courses[0];
    const list = [
      { ...base, code: "A1", title: "Calculus 12", subject: "Physics" },
      { ...base, code: "A2", title: "Applied Physics 12", subject: "Physics" },
      { ...base, code: "A3", title: "Physics 11", subject: "Physics" },
    ];
    expect(sortCourses(list, "best", "physics").map((c) => c.code)).toEqual(["A3", "A2", "A1"]);
  });

  it("sorts numbers naturally and does not mutate its input", () => {
    const list = ["Art 10", "Art 9"].map((title) => ({ ...courses[0], title }));
    expect(sortCourses(list, "title").map((c) => c.title)).toEqual(["Art 9", "Art 10"]);
    expect(list[0].title).toBe("Art 10");
  });
});

describe("highlightParts", () => {
  it("marks matches in the original, accented text", () => {
    expect(highlightParts("Le Français 10", "francais")).toEqual([
      { text: "Le ", match: false },
      { text: "Français", match: true },
      { text: " 10", match: false },
    ]);
  });
});

describe("URL params", () => {
  it("round-trips filters and sort", () => {
    const f: Filters = { query: "math", grades: ["10", "11"], categories: ["Ministry"], languages: ["French"], subjects: ["Arts, Design & More"], credits: ["4"], requirements: [] };
    const params = new URLSearchParams(filtersToParams(f, "grade").toString());
    expect(filtersFromParams(params)).toEqual(f);
    expect(sortFromParams(params)).toBe("grade");
  });

  it("keeps unrelated params and ignores an unknown sort", () => {
    expect(filtersToParams(emptyFilters, "best", new URLSearchParams("ref=x&q=old")).toString()).toBe("ref=x");
    expect(sortFromParams(new URLSearchParams("sort=bogus"))).toBe("best");
  });
});

describe("registry-style data", () => {
  const base = { ...courses[0], credits: "1,2,4", subject: "26 LIFE SCIENCES", subCategory: "01 BIOLOGY, GENERAL" };
  const life = { ...base, code: "2601011", grade: "11", title: "Life Sciences 11", gradRequirement: "Science 11 or 12,Elective" };
  const math = { ...base, code: "2701102", grade: "10", title: "Mathematics 10", subject: "27 MATHEMATICS", subCategory: null, gradRequirement: "Mathematics 10,Elective" };
  const ap = { ...life, code: "2601099", grade: "12", title: "AP Biology 12", category: "External Credential" };
  const find = (f: Partial<Filters>) => filterCourses([life, math, ap], { ...emptyFilters, ...f }).map((c) => c.code);

  it("matches any one of a course's credit options", () => {
    expect(find({ credits: ["2"] })).toHaveLength(3);
    expect(find({ credits: ["3"] })).toHaveLength(0);
    expect(getFilterOptions([life]).credits.map((o) => o.value)).toEqual(["1", "2", "4"]);
  });

  it("filters by graduation requirement", () => {
    expect(find({ requirements: ["science-11-12"] })).toEqual(["2601011", "2601099"]);
    expect(getFilterOptions([life, math]).requirements).toContainEqual({ value: "math-10", count: 1 });
  });

  it("finds a course by its sub-category", () => {
    expect(find({ query: "biology" })).toEqual(["2601011", "2601099"]);
  });

  it("does not match a grade number buried in a course code or subject number", () => {
    expect(find({ query: "math 11" })).toEqual([]);
    expect(find({ query: "math 26" })).toEqual([]);
  });

  it("matches AP and IB as whole words only", () => {
    const college = { ...ap, code: "3", title: "Capilano University Business 12A" };
    const codes = (query: string) => filterCourses([ap, college], { ...emptyFilters, query }).map((c) => c.code);
    expect(codes("ap")).toEqual(["2601099"]);
    expect(codes("capi")).toEqual(["3"]);
  });

  it("ignores periods and apostrophes", () => {
    const bc = { ...life, code: "1", title: "BC First Peoples 12" };
    const halq = { ...life, code: "2", title: "HALQ'EMEYLEM 11" };
    const codes = (query: string) => filterCourses([bc, halq], { ...emptyFilters, query }).map((c) => c.code);
    expect(codes("b.c. first peoples")).toEqual(["1"]);
    expect(codes("halqemeylem")).toEqual(["2"]);
  });

  it("puts school courses ahead of external ones", () => {
    expect(sortCourses([ap, life], "best").map((c) => c.code)).toEqual(["2601011", "2601099"]);
  });
});
