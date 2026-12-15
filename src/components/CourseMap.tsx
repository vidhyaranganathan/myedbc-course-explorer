"use client";

import { useMemo, useState } from "react";
import type { CourseListItem } from "@/lib/types";
import { filterCourses, type Filters } from "@/lib/search";

/**
 * Course map: one column per group (grade, category, …). Each column is a big
 * mono count above a stack of course-code chips whose height scales with the
 * group's size — a bar chart you can read and click. Clicking a column toggles
 * that value in the shared filters.
 */

type DimKey = "grades" | "categories" | "languages" | "credits";

interface Dimension {
  key: DimKey;
  tab: string;
  field: (c: CourseListItem) => string | null;
  label: (v: string) => string;
  order: "numeric" | "count";
}

const DIMENSIONS: Dimension[] = [
  { key: "grades", tab: "By grade", field: (c) => c.grade, label: (v) => `Grade ${v}`, order: "numeric" },
  { key: "categories", tab: "By category", field: (c) => c.category, label: (v) => v, order: "count" },
  { key: "languages", tab: "By language", field: (c) => c.language, label: (v) => v, order: "count" },
  { key: "credits", tab: "By credits", field: (c) => c.credits, label: (v) => `${v} credits`, order: "numeric" },
];

const TONES = ["tone-red", "tone-amber", "tone-green", "tone-blue"] as const;

const NAMED_TONES: Record<string, (typeof TONES)[number]> = {
  "10": "tone-red",
  "11": "tone-amber",
  "12": "tone-green",
  Ministry: "tone-blue",
  "Board Authority Authorized": "tone-green",
  "Locally Developed": "tone-amber",
  "External Credential": "tone-red",
};

const MAX_CHIPS = 10;
const MAX_COLUMNS = 6;

interface Column {
  value: string;
  count: number;
  codes: string[];
}

export function chipCount(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  // sqrt keeps small groups visible next to very large ones
  return Math.max(1, Math.round(MAX_CHIPS * Math.sqrt(count / max)));
}

export default function CourseMap({
  courses,
  filters,
  onToggle,
}: {
  courses: CourseListItem[];
  filters: Filters;
  onToggle: (key: DimKey, value: string) => void;
}) {
  const [dimKey, setDimKey] = useState<DimKey>("grades");
  const dim = DIMENSIONS.find((d) => d.key === dimKey)!;
  const selected = filters[dimKey];

  const columns = useMemo<Column[]>(() => {
    // Like the filter chips: apply every filter except this dimension's own.
    const base = filterCourses(courses, { ...filters, [dimKey]: [] });
    const groups = new Map<string, string[]>();
    for (const c of base) {
      const v = dim.field(c);
      if (!v) continue;
      const list = groups.get(v);
      if (list) list.push(c.code);
      else groups.set(v, [c.code]);
    }
    const cols = [...groups.entries()].map(([value, codes]) => ({ value, count: codes.length, codes }));
    cols.sort((a, b) =>
      dim.order === "numeric"
        ? Number(a.value) - Number(b.value) || a.value.localeCompare(b.value)
        : b.count - a.count
    );
    return cols.slice(0, MAX_COLUMNS);
  }, [courses, filters, dimKey, dim]);

  const max = columns.reduce((m, c) => Math.max(m, c.count), 0);

  return (
    <section aria-labelledby="course-map-heading" className="animate-rise" style={{ animationDelay: "120ms" }}>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h2 id="course-map-heading" className="font-display text-[28px] sm:text-[32px] tracking-[-0.02em] leading-tight">
            Course map
          </h2>
          <p className="text-[15px] text-ink-soft mt-1">
            Each stack is sized by how many courses it holds. Click one to filter.
          </p>
        </div>
        <div role="tablist" aria-label="Group courses" className="flex flex-wrap gap-1.5">
          {DIMENSIONS.map((d) => {
            const active = d.key === dimKey;
            return (
              <button
                key={d.key}
                role="tab"
                aria-selected={active}
                onClick={() => setDimKey(d.key)}
                className={`text-[14px] px-3.5 py-2 rounded-[6px] border transition-colors ${
                  active
                    ? "bg-ink text-paper border-ink"
                    : "bg-surface text-ink border-line hover:bg-surface-strong"
                }`}
              >
                {d.tab}
              </button>
            );
          })}
        </div>
      </div>

      {columns.length === 0 ? (
        <p className="text-[15px] text-ink-soft py-10">Nothing to map for the current filters.</p>
      ) : (
        <div className="-mx-5 px-5 sm:mx-0 sm:px-0 overflow-x-auto">
          <div key={dimKey} className="flex items-end gap-3 sm:gap-5 min-w-max sm:min-w-0">
            {columns.map((col, i) => {
              const tone = NAMED_TONES[col.value] ?? TONES[i % TONES.length];
              const n = chipCount(col.count, max);
              const isActive = selected.includes(col.value);
              const dimmed = selected.length > 0 && !isActive;
              const label = dim.label(col.value);
              return (
                <button
                  key={col.value}
                  type="button"
                  onClick={() => onToggle(dimKey, col.value)}
                  aria-pressed={isActive}
                  aria-label={`${label}: ${col.count.toLocaleString()} courses. ${isActive ? "Remove" : "Apply"} filter`}
                  className={`${tone} group flex-1 min-w-[150px] sm:min-w-0 sm:max-w-[260px] text-left rounded-[6px] border p-2.5 transition-all duration-200 ${
                    isActive
                      ? "border-ink bg-surface"
                      : "border-transparent hover:border-line hover:bg-surface/60"
                  } ${dimmed ? "opacity-45 hover:opacity-100" : ""}`}
                >
                  <span className="block font-mono text-[22px] sm:text-[26px] font-medium tabular-nums text-ink mb-1.5">
                    {col.count.toLocaleString()}
                  </span>
                  <span className="flex flex-col gap-[5px]" aria-hidden="true">
                    {col.codes.slice(0, n).map((code, j) => (
                      <span
                        key={`${code}-${j}`}
                        className="chip-tone animate-chip block truncate rounded-[3px] px-2 h-[22px] leading-[20px] font-mono text-[12px] transition-transform duration-150 group-hover:translate-x-0.5"
                        style={{ animationDelay: `${i * 60 + (n - j) * 25}ms` }}
                      >
                        {code}
                        {j === 0 && col.count > n && (
                          <span className="opacity-60"> · +{(col.count - n).toLocaleString()}</span>
                        )}
                      </span>
                    ))}
                  </span>
                  <span className="block mt-2 text-[14px] font-semibold text-ink leading-snug">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
