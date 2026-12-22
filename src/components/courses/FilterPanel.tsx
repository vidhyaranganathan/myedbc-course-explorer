"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { Filters } from "@/lib/search";
import { formatSubject } from "@/lib/display";
import { REQUIREMENTS, requirementLabel } from "@/lib/requirements";
import { CATEGORY_GLOSSARY, categoryTone } from "./categories";

export type FilterKey = keyof Omit<Filters, "query">;
type Option = { value: string; count: number };

const LANGUAGE_PREVIEW = 6;

/** Keeps selected values on screen even when the other filters leave them with no courses. */
function withSelected(options: Option[], selected: string[]): Option[] {
  const missing = selected.filter((v) => !options.some((o) => o.value === v));
  return [...options, ...missing.map((value) => ({ value, count: 0 }))];
}

export default function FilterPanel({
  filters,
  options,
  onToggle,
  onClear,
}: {
  filters: Filters;
  options: Record<FilterKey, Option[]>;
  onToggle: (key: FilterKey, value: string) => void;
  onClear: (key: FilterKey) => void;
}) {
  const [showGuide, setShowGuide] = useState(false);
  const [allLanguages, setAllLanguages] = useState(false);

  const grades = withSelected(options.grades, filters.grades).sort((a, b) => Number(a.value) - Number(b.value));
  const languages = withSelected(options.languages, filters.languages).sort((a, b) => b.count - a.count);
  const shownLanguages = allLanguages
    ? languages
    : languages.filter((l, i) => i < LANGUAGE_PREVIEW || filters.languages.includes(l.value));
  const credits = withSelected(options.credits, filters.credits).sort((a, b) => Number(a.value) - Number(b.value));

  const requirementOrder = (id: string) => REQUIREMENTS.findIndex((r) => r.id === id);
  const requirements = withSelected(options.requirements, filters.requirements).sort(
    (a, b) => requirementOrder(a.value) - requirementOrder(b.value)
  );

  return (
    <div className="flex flex-col gap-6">
      <FilterGroup label="Grade">
        <div className="grid grid-cols-3 gap-1.5">
          {grades.map((o) => (
            <Chip key={o.value} active={filters.grades.includes(o.value)} onClick={() => onToggle("grades", o.value)} center>
              Grade {o.value}
            </Chip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup label="Counts toward">
        <CheckboxDropdown
          label="Counts toward"
          allLabel="Any requirement"
          selected={filters.requirements}
          options={requirements}
          onToggle={(v) => onToggle("requirements", v)}
          onClear={() => onClear("requirements")}
          formatOption={requirementLabel}
        />
      </FilterGroup>

      <FilterGroup label="Subject">
        <CheckboxDropdown
          label="Subject"
          allLabel="All subjects"
          selected={filters.subjects}
          options={withSelected(options.subjects, filters.subjects).sort((a, b) => formatSubject(a.value).localeCompare(formatSubject(b.value)))}
          formatOption={formatSubject}
          onToggle={(v) => onToggle("subjects", v)}
          onClear={() => onClear("subjects")}
        />
      </FilterGroup>

      <FilterGroup label="Category">
        <div className="flex flex-col gap-1.5">
          {withSelected(options.categories, filters.categories).map((o) => (
            <Chip key={o.value} active={filters.categories.includes(o.value)} onClick={() => onToggle("categories", o.value)} count={o.count}>
              <span className={`${categoryTone(o.value)} tone-dot`} aria-hidden="true" />
              {o.value}
            </Chip>
          ))}
        </div>
        <button
          onClick={() => setShowGuide((s) => !s)}
          aria-expanded={showGuide}
          className="mt-2.5 py-1 text-[13.5px] text-ink-soft hover:text-ink link-ink"
        >
          What do these mean?
        </button>
        {showGuide && (
          <div className="mt-2 rounded-[8px] bg-surface p-3.5 text-[13.5px] leading-snug animate-slide-down">
          <dl className="flex flex-col gap-3">
            {[...CATEGORY_GLOSSARY, { name: "Credits", tone: "", description: "How much a course is worth. You need at least 80 to graduate", counts: "" }].map((c) => (
              <div key={c.name}>
                <dt className="font-semibold text-ink">{c.name}</dt>
                <dd className="mt-0.5 text-ink-soft">{c.description}. {c.counts}</dd>
              </div>
            ))}
          </dl>
          <Link href="/guide" className="link-ink mt-3 inline-block font-medium text-ink">Read the full credits guide</Link>
          </div>
        )}
      </FilterGroup>

      <FilterGroup label="Language">
        <div className="flex flex-wrap gap-1.5">
          {shownLanguages.map((o) => (
            <Chip key={o.value} active={filters.languages.includes(o.value)} onClick={() => onToggle("languages", o.value)}>
              {o.value}
            </Chip>
          ))}
        </div>
        {languages.length > LANGUAGE_PREVIEW && (
          <button onClick={() => setAllLanguages((s) => !s)} aria-expanded={allLanguages} className="mt-2.5 py-1 text-[13.5px] text-ink-soft hover:text-ink link-ink">
            {allLanguages ? "Show fewer languages" : `Show all ${languages.length} languages`}
          </button>
        )}
      </FilterGroup>

      <FilterGroup label="Credits">
        <CheckboxDropdown
          label="Credits"
          allLabel="All credits"
          selected={filters.credits}
          options={credits}
          onToggle={(v) => onToggle("credits", v)}
          onClear={() => onClear("credits")}
          formatOption={(v) => `${v} ${v === "1" ? "credit" : "credits"}`}
        />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={`${label} filter`}>
      <p className="mb-2 text-[14px] font-semibold text-ink">{label}</p>
      {children}
    </div>
  );
}

function Chip({
  active, onClick, count, center, children,
}: {
  active: boolean;
  onClick: () => void;
  count?: number;
  center?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-2 min-h-10 px-3 py-1.5 rounded-[6px] text-[14px] text-left border transition-colors duration-150 cursor-pointer ${center ? "justify-center !px-1" : ""} ${
        active ? "bg-ink text-paper border-ink font-medium" : "bg-paper-pure text-ink border-line hover:border-ink-faint"
      }`}
    >
      {children}
      {count !== undefined && (
        <span aria-hidden="true" className={`ml-auto text-[13px] tabular-nums ${active ? "opacity-75" : "text-ink-soft"}`}>
          {count.toLocaleString()}
        </span>
      )}
    </button>
  );
}

/** Button that opens an inline checkbox list, so it never gets clipped by the scrolling sidebar. */
function CheckboxDropdown({
  label, allLabel, selected, options, onToggle, onClear, formatOption = (v) => v,
}: {
  label: string;
  allLabel: string;
  selected: string[];
  options: Option[];
  onToggle: (value: string) => void;
  onClear: () => void;
  formatOption?: (v: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const hasSelection = selected.length > 0;
  const buttonLabel = !hasSelection ? allLabel : selected.length === 1 ? formatOption(selected[0]) : `${selected.length} selected`;

  return (
    <div className={`rounded-[6px] border bg-paper-pure overflow-hidden ${hasSelection ? "border-ink" : "border-line"}`}>
      <div className="flex items-stretch">
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex-1 min-w-0 px-3 h-10 text-left flex items-center gap-2 cursor-pointer focus-visible:outline-offset-[-2px]"
        >
          <span className={`flex-1 truncate text-[14px] text-ink ${hasSelection ? "font-medium" : ""}`}>{buttonLabel}</span>
          <svg className={`w-4 h-4 shrink-0 text-ink-soft transition-transform duration-150 ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {hasSelection && (
          <button
            onClick={onClear}
            aria-label={`Clear ${label} filter`}
            className="w-10 flex items-center justify-center border-l border-line text-ink-soft hover:text-accent hover:bg-accent-faint transition-colors cursor-pointer focus-visible:outline-offset-[-2px]"
          >
            <svg width="9" height="9" viewBox="0 0 8 8" fill="none" aria-hidden="true">
              <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      {open && (
        <div role="group" aria-label={`${label} options`} className="max-h-72 overflow-y-auto border-t border-line py-1">
          {options.map((o) => (
            <label key={o.value} className="flex items-center gap-2.5 px-3 py-2 hover:bg-surface cursor-pointer">
              <input type="checkbox" checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} className="w-4 h-4 shrink-0 accent-ink" />
              <span className="flex-1 text-[14px] leading-snug text-ink">{formatOption(o.value)}</span>
              <span className="text-[13px] tabular-nums text-ink-soft">{o.count.toLocaleString()}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
