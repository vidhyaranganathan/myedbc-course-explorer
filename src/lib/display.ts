// The registry data is written for systems, not people: subjects like "13 EDUCATION", credits like
// "1,2,4", and mostly upper-case titles. These helpers tidy it for display. Filters keep raw values.

import type { CourseListItem } from "./types";

const SMALL_WORDS = new Set(
  "an and as at by for from in into of on or the to with au aux avec dans de des du en et la le les ou par pour sur un une".split(" ")
);
const ACRONYMS = new Set(
  ("ab adapt adst aidt ap asl bc bcit ba cdta cefr cnc cotr dele delf ece efp fn hl hsk ib icbc ids ii iii iv istd it jibc kpu lcm llda lti " +
    "nm ns nvit rcm sfu sl stamp tfi tocfl tru ubc uvic viu yct yu").split(" ")
);
const ABBREVIATIONS: Record<string, string> = { col: "College", uni: "University", inst: "Institute", govt: "Government" };
const TYPOS: Record<string, string> = { philosopy: "Philosophy" };

function titleCase(text: string): string {
  let first = true;
  return text.replace(/\p{L}+(?:['’]\p{L}+)*/gu, (word, offset: number) => {
    const lower = word.toLowerCase();
    if (/^(st|nd|rd|th)$/.test(lower) && /\d/.test(text[offset - 1] ?? "")) return lower;
    const isFirst = first;
    first = false;
    if (ABBREVIATIONS[lower]) return ABBREVIATIONS[lower];
    if (TYPOS[lower]) return TYPOS[lower];
    // Single letters are section marks (12A, Literature A) or initials (B.C.).
    if (word.length === 1) return word;
    if (ACRONYMS.has(lower)) return word.toUpperCase();
    if (!isFirst && SMALL_WORDS.has(lower)) return lower;
    return lower.replace(/^(\p{L}['’])?(\p{L})/u, (_, prefix = "", letter: string) => (isFirst ? prefix.toUpperCase() : prefix) + letter.toUpperCase());
  });
}

/** "13 EDUCATION" -> "Education". */
export function formatSubject(subject: string): string {
  const name = subject.replace(/^\d+\s+/, "").replace(/\.$/, "");
  return name === name.toUpperCase() ? titleCase(name) : name;
}

function isMostlyUpperCase(text: string): boolean {
  const letters = [...text].filter((c) => c.toLowerCase() !== c.toUpperCase());
  return letters.length > 0 && letters.filter((c) => c === c.toUpperCase()).length / letters.length > 0.7;
}

export function formatTitle(course: Pick<CourseListItem, "title" | "gradRequirement">): string {
  // First Nations language names have their own capitalization (SENĆOŦEN), so leave them as published.
  const hasOwnSpelling = /Indigenous-focused/.test(course.gradRequirement ?? "") && !/^(EFP|ENGLISH|B\.?C|CONTEMP)/.test(course.title);
  return isMostlyUpperCase(course.title) && !hasOwnSpelling ? titleCase(course.title) : course.title;
}

/** "1,2,4" -> [1, 2, 4]. */
export function creditOptions(credits: string | null): number[] {
  return (credits ?? "").split(",").map(Number).filter((n) => Number.isFinite(n) && n > 0);
}

/** "1,2,4" -> "1, 2 or 4 credits". */
export function formatCredits(credits: string | null): string | null {
  const options = creditOptions(credits);
  if (options.length === 0) return null;
  const list = options.length === 1 ? String(options[0]) : `${options.slice(0, -1).join(", ")} or ${options[options.length - 1]}`;
  return `${list} ${list === "1" ? "credit" : "credits"}`;
}
