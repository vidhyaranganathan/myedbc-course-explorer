"use client";

import { useState } from "react";
import Link from "next/link";
import type { CourseListItem } from "@/lib/types";
import { highlightParts } from "@/lib/search";
import { formatCredits, formatSubject } from "@/lib/display";
import { describeRequirement } from "@/lib/requirements";
import { courseEntryId, entryFromCourse } from "@/lib/plan";
import { updatePlan, usePlan } from "@/lib/use-plan";
import { categoryInfo, categoryTone } from "./categories";

export default function CourseCard({
  course, query, expanded, onToggle,
}: {
  course: CourseListItem;
  query: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const description = (course.publishedDescription ?? "").trim();
  const info = categoryInfo(course.category);

  return (
    <article
      className={`rounded-[8px] border bg-paper-pure overflow-hidden transition-[box-shadow,border-color] duration-200 ${
        expanded ? "border-ink-faint shadow-soft" : "border-line hover:border-ink-faint"
      }`}
    >
      {/* The whole row toggles; the button is the accessible control. */}
      <div onClick={onToggle} className="flex items-start gap-3.5 sm:gap-5 p-4 sm:p-5 cursor-pointer">
        <div className="shrink-0 w-12 sm:w-14 rounded-[6px] bg-surface py-2 text-center" aria-label={`Grade ${course.grade}`} role="img">
          <span className="block text-[11px] leading-none text-ink-soft">Grade</span>
          <span className="mt-1 block font-display text-[22px] sm:text-[24px] font-semibold leading-none text-ink">{course.grade}</span>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-display text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] leading-[1.25] text-ink">
            <Highlighted text={course.title} query={query} />
          </h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-soft">
            <span className="font-mono text-[13px] text-accent"><Highlighted text={course.code} query={query} /></span>
            {course.credits && <span>{formatCredits(course.credits)}</span>}
            {course.subject && <span>{formatSubject(course.subject)}</span>}
            <span className={`${categoryTone(course.category)} inline-flex items-center gap-1.5`}>
              <span className="tone-dot" aria-hidden="true" />
              {course.category}
            </span>
            {course.language !== "English" && <span>{course.language}</span>}
          </p>
          {!expanded && description && (
            <p className="mt-2.5 text-[14.5px] leading-[1.55] text-ink-soft line-clamp-2 max-w-[75ch]">{description}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <AddToCredits course={course} />
            {course.gradRequirement && (
              course.gradRequirement === "Elective" ? (
                <span className="text-[13.5px] text-ink-soft">Counts as an elective</span>
              ) : (
                <span className="tone-green chip-tone rounded-[4px] px-2 py-0.5 text-[13.5px] font-medium">
                  Counts toward {describeRequirement(course.gradRequirement)}
                </span>
              )
            )}
          </div>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          aria-label={`Toggle details for ${course.title}`}
          aria-expanded={expanded}
          className="shrink-0 w-10 h-10 -mr-1.5 -mt-1 flex items-center justify-center rounded-[6px] text-ink-soft hover:bg-surface hover:text-ink transition-colors"
        >
          <svg className={`w-4 h-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="border-t border-line px-4 sm:px-5 sm:pl-[96px] py-5 flex flex-col gap-5 animate-fade-in">
          {description ? (
            <div>
              <h4 className="text-[13px] font-semibold text-ink-soft">Published description</h4>
              <p className="mt-1.5 text-[16px] leading-[1.65] text-ink whitespace-pre-line text-pretty max-w-[70ch]">{description}</p>
            </div>
          ) : (
            <p className="text-[14.5px] text-ink-soft">No description available for this course yet.</p>
          )}

          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 border-t border-line pt-5">
            <DetailField label="Subject" value={course.subject && formatSubject(course.subject)} />
            <DetailField label="Sub-category" value={course.subCategory && formatSubject(course.subCategory)} />
            <DetailField label="Language" value={course.language} />
            <DetailField label="Grad requirement" value={describeRequirement(course.gradRequirement)} />
          </dl>

          {info && (
            <p className={`${info.tone} chip-tone rounded-[6px] px-3.5 py-2.5 text-[14.5px] leading-[1.5]`}>
              <strong className="font-semibold">{info.name}:</strong> {info.counts}{" "}
              <Link href={info.name === "External Credential" ? "/guide#external" : "/guide"} className="underline underline-offset-4">
                How credits work
              </Link>
            </p>
          )}

          <CopyBar course={course} />
        </div>
      )}
    </article>
  );
}

function AddToCredits({ course }: { course: CourseListItem }) {
  const { plan } = usePlan();
  const id = courseEntryId(course);
  const added = plan.entries.some((e) => e.id === id);

  return (
    <span className="inline-flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() =>
          updatePlan((p) => ({
            ...p,
            entries: added ? p.entries.filter((e) => e.id !== id) : [...p.entries, entryFromCourse(course)],
          }))
        }
        aria-label={`${added ? "Remove" : "Add"} ${course.title} ${added ? "from" : "to"} my credits`}
        className={`h-9 px-2.5 sm:px-3 whitespace-nowrap rounded-[6px] border text-[14px] font-medium transition-colors ${
          added ? "border-ink bg-ink text-paper" : "border-line bg-paper-pure text-ink hover:border-ink-faint"
        }`}
      >
        {added ? "Added" : "Add to my credits"}
      </button>
      {added && <Link href="/credits" className="text-[14px] text-ink link-ink">View my credits</Link>}
    </span>
  );
}

function Highlighted({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return text;
  return highlightParts(text, query).map((p, i) => (p.match ? <mark key={i}>{p.text}</mark> : p.text));
}

function DetailField({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-[13px] text-ink-soft">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-ink">{value}</dd>
    </div>
  );
}

/** Mono citation line + Copy button, for pasting a course into notes or email. */
function CopyBar({ course }: { course: CourseListItem }) {
  const [copied, setCopied] = useState(false);
  const text = [
    course.code,
    course.title,
    `Grade ${course.grade}`,
    formatCredits(course.credits),
    course.category,
  ].filter(Boolean).join(" · ");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); fail quietly.
    }
  }

  return (
    <div className="flex items-stretch gap-1.5 rounded-[8px] border border-line bg-paper-pure p-1.5">
      <code className="flex-1 min-w-0 truncate px-3 py-2 rounded-[5px] bg-paper font-mono text-[13px] text-ink-soft" title={text}>
        {text}
      </code>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); void copy(); }}
        aria-label={`Copy ${course.code} summary`}
        className="shrink-0 px-4 rounded-[6px] bg-accent text-paper-pure text-[14px] font-medium hover:bg-accent-dark transition-colors"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
