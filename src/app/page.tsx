"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import type { CourseListItem } from "@/lib/types";
import { filterCourses, getFilterOptions, filtersEqual, emptyFilters, type Filters } from "@/lib/search";
import type { SavedFilterSet } from "@/lib/user-types";
import CourseMap from "@/components/CourseMap";

const PAGE_SIZE = 50;

const CATEGORY_GLOSSARY = [
  { name: "Ministry", tone: "tone-blue", description: "Courses developed by the BC Ministry of Education" },
  { name: "Board Authority Authorized", tone: "tone-green", description: "Courses approved by local school boards" },
  { name: "Locally Developed", tone: "tone-amber", description: "Courses developed by individual schools" },
  { name: "External Credential", tone: "tone-red", description: "Approved external courses students can take to earn course credits" },
];

const CATEGORY_TONE: Record<string, string> = Object.fromEntries(CATEGORY_GLOSSARY.map((c) => [c.name, c.tone]));

/** Small mono uppercase label, the page's "eyebrow" style. */
const EYEBROW = "font-mono text-[11px] font-medium tracking-[0.14em] uppercase";

export default function Home() {
  const [courses, setCourses] = useState<CourseListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showGlossary, setShowGlossary] = useState(false);
  // undefined = loading
  const [isSignedIn, setIsSignedIn] = useState<boolean | undefined>(undefined);
  const [savedSets, setSavedSets] = useState<SavedFilterSet[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  // Press "/" anywhere (outside a text field) to jump to search.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: { isSignedIn: boolean }) => setIsSignedIn(d.isSignedIn))
      .catch(() => setIsSignedIn(false));
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    fetch("/api/user/filters")
      .then((r) => (r.ok ? r.json() : []))
      .then((sets: SavedFilterSet[]) => {
        if (cancelled) return;
        setSavedSets(sets);
        const params = new URLSearchParams(window.location.search);
        const loadId = params.get("loadFilterSet");
        const target = loadId
          ? sets.find((s) => s.id === loadId)
          : sets.find((s) => s.isDefault);
        if (target) setFilters(target.filters);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isSignedIn]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/courses")
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load courses (${r.status})`);
        return r.json();
      })
      .then((data: CourseListItem[]) => {
        if (!cancelled) setCourses(data);
      })
      .catch((e: Error) => {
        if (!cancelled) setLoadError(e.message);
      });
    return () => { cancelled = true; };
  }, []);

  const filterOptions = useMemo(() => {
    const all = courses ?? [];
    return {
      grades:     getFilterOptions(filterCourses(all, { ...filters, grades: [] })).grades,
      categories: getFilterOptions(filterCourses(all, { ...filters, categories: [] })).categories,
      languages:  getFilterOptions(filterCourses(all, { ...filters, languages: [] })).languages,
      subjects:   getFilterOptions(filterCourses(all, { ...filters, subjects: [] })).subjects,
      credits:    getFilterOptions(filterCourses(all, { ...filters, credits: [] })).credits,
    };
  }, [courses, filters]);
  const results = useMemo(() => filterCourses(courses ?? [], filters), [courses, filters]);
  const paged = useMemo(() => results.slice(0, (page + 1) * PAGE_SIZE), [results, page]);
  const hasMore = paged.length < results.length;
  const activeSet = useMemo(
    () => savedSets.find((s) => filtersEqual(s.filters, filters)) ?? null,
    [savedSets, filters]
  );

  function upsertSavedSet(set: SavedFilterSet) {
    setSavedSets((cur) => {
      const withoutStaleDefault = set.isDefault
        ? cur.map((s) => (s.id === set.id ? s : { ...s, isDefault: false }))
        : cur;
      const idx = withoutStaleDefault.findIndex((s) => s.id === set.id);
      if (idx === -1) return [...withoutStaleDefault, set];
      const next = [...withoutStaleDefault];
      next[idx] = set;
      return next;
    });
  }

  function updateQuery(value: string) {
    setFilters((f) => ({ ...f, query: value }));
    setPage(0);
    setExpanded(null);
  }

  function toggleFilter(key: keyof Omit<Filters, "query">, value: string) {
    setFilters((f) => {
      const current = f[key] as string[];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...f, [key]: next };
    });
    setPage(0);
    setExpanded(null);
  }

  function reset() {
    setFilters(emptyFilters);
    setPage(0);
    setExpanded(null);
  }

  function toggleExpand(course: CourseListItem) {
    const key = `${course.code}-${course.grade}`;
    setExpanded((cur) => (cur === key ? null : key));
  }

  const hasFilters =
    filters.query !== "" ||
    filters.grades.length > 0 ||
    filters.categories.length > 0 ||
    filters.languages.length > 0 ||
    filters.subjects.length > 0 ||
    filters.credits.length > 0;
  const isLoading = courses === null && !loadError;
  const total = courses?.length ?? 0;
  const stats = useMemo(() => {
    const all = courses ?? [];
    return {
      subjects: new Set(all.map((c) => c.subject).filter(Boolean)).size,
      languages: new Set(all.map((c) => c.language)).size,
      described: all.filter((c) => (c.publishedDescription ?? "").trim().length > 0).length,
    };
  }, [courses]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 sm:pt-20">

      {/* Hero */}
      <header className="animate-rise">
        <p className={`${EYEBROW} text-accent`}>BC Course Finder</p>
        <h1 className="mt-5 font-display text-[40px] sm:text-[56px] lg:text-[68px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink max-w-[16ch] text-balance">
          Every course in BC&rsquo;s graduation program
        </h1>
        <p className="mt-6 text-[17px] sm:text-[19px] leading-[1.55] text-ink-soft max-w-[62ch] text-pretty">
          Explore {courses ? total.toLocaleString() : "…"} British Columbia courses for grades 10–12
          in the 2023 Graduation Program. Map them, filter them, and save the views you use most.
        </p>

        <dl className="mt-10 grid grid-cols-2 sm:grid-cols-4 border-y border-line divide-x divide-line">
          {[
            { k: "Courses", v: total },
            { k: "Subjects", v: stats.subjects },
            { k: "Languages", v: stats.languages },
            { k: "With descriptions", v: stats.described },
          ].map((s, i) => (
            <div key={s.k} className={`py-5 px-4 sm:px-6 first:pl-0 ${i === 2 ? "max-sm:pl-0 max-sm:border-l-0" : ""} ${i >= 2 ? "max-sm:border-t max-sm:border-line" : ""}`}>
              <dt className={`${EYEBROW} text-ink-faint`}>{s.k}</dt>
              <dd className="mt-2 font-mono text-[26px] sm:text-[30px] tabular-nums text-ink">
                {courses ? s.v.toLocaleString() : "—"}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Course map */}
      {courses && courses.length > 0 && (
        <div className="mt-16 sm:mt-20">
          <CourseMap courses={courses} filters={filters} onToggle={toggleFilter} />
        </div>
      )}

      {/* Explore panel */}
      <section
        aria-label="Search and filter courses"
        className="mt-16 sm:mt-20 rounded-[10px] border border-line bg-surface p-4 sm:p-7 lg:p-8 animate-rise"
        style={{ animationDelay: "200ms" }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-[26px] sm:text-[30px] tracking-[-0.02em] leading-tight">Explore courses</h2>
          <button
            onClick={() => setShowGlossary((s) => !s)}
            className="text-[14px] text-ink-soft hover:text-ink link-ink inline-flex items-center gap-1.5"
            aria-expanded={showGlossary}
          >
            Course categories &amp; credits guide
            <svg
              className={`w-3.5 h-3.5 transition-transform duration-200 ${showGlossary ? "rotate-180" : ""}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Glossary */}
        {showGlossary && (
          <div className="mt-5 animate-slide-down">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CATEGORY_GLOSSARY.map((cat) => (
                <div key={cat.name} className={`${cat.tone} rounded-[6px] bg-paper-pure border border-line border-l-[3px] px-4 py-3.5`} style={{ borderLeftColor: "var(--t)" }}>
                  <span className="text-[14px] font-semibold" style={{ color: "var(--t)" }}>{cat.name}</span>
                  <p className="text-[13.5px] leading-snug text-ink-soft mt-1">{cat.description}</p>
                </div>
              ))}
            </div>
            <p className="text-[13.5px] text-ink-soft mt-3">
              <strong className="text-ink font-semibold">Credits</strong> indicate how many credits a course earns toward graduation.
            </p>
          </div>
        )}

        {/* Search */}
        <div className="relative mt-6">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-ink-faint pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={searchRef}
            type="text"
            value={filters.query}
            onChange={(e) => updateQuery(e.target.value)}
            placeholder="Search by course title, code, or subject..."
            disabled={isLoading || !!loadError}
            aria-label="Search courses"
            className="w-full pl-11 pr-14 h-[52px] rounded-[8px] border border-line bg-paper-pure text-[16px] text-ink placeholder:text-ink-faint shadow-[0_1px_0_rgba(0,0,0,0.02)] focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-[border-color,box-shadow] disabled:opacity-60"
          />
          <kbd className="hidden sm:flex absolute right-3.5 top-1/2 -translate-y-1/2 h-6 min-w-6 px-1.5 items-center justify-center rounded-[4px] border border-line bg-surface font-mono text-[12px] text-ink-faint">
            /
          </kbd>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-3.5">
          <ChipGroup
            label="Grade"
            options={filterOptions.grades}
            selected={filters.grades}
            onToggle={(v) => toggleFilter("grades", v)}
            formatOption={(v) => `Grade ${v}`}
          />
          <ChipGroup
            label="Language"
            options={filterOptions.languages}
            selected={filters.languages}
            onToggle={(v) => toggleFilter("languages", v)}
          />
          <ChipGroup
            label="Category"
            options={filterOptions.categories}
            selected={filters.categories}
            onToggle={(v) => toggleFilter("categories", v)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
          <MultiSelectDropdown
            label="Subject"
            selected={filters.subjects}
            options={filterOptions.subjects}
            onToggle={(v) => toggleFilter("subjects", v)}
            onClear={() => setFilters((f) => ({ ...f, subjects: [] }))}
          />
          <MultiSelectDropdown
            label="Credits"
            selected={filters.credits}
            options={filterOptions.credits}
            onToggle={(v) => toggleFilter("credits", v)}
            onClear={() => setFilters((f) => ({ ...f, credits: [] }))}
            formatOption={(v) => `${v} credits`}
          />
        </div>

        {hasFilters && (
          <div className="mt-5 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-3 animate-fade-in">
            <button onClick={reset} className="text-[14px] text-accent hover:text-accent-dark font-medium transition-colors flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Clear all filters
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {activeSet && (
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink bg-paper-pure border border-line rounded-[6px] px-3 py-1.5">
                  <svg className="w-3 h-3 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                  <span>Viewing: {activeSet.name}</span>
                  {activeSet.isDefault && (
                    <span className={`${EYEBROW} text-accent border-l border-line pl-1.5 ml-0.5 !text-[10px]`}>
                      Default
                    </span>
                  )}
                </span>
              )}
              {isSignedIn ? (
                <SaveFiltersButton filters={filters} existingSets={savedSets} onSaved={upsertSavedSet} />
              ) : (
                <Link
                  href="/login"
                  className="text-[14px] font-medium text-paper bg-ink rounded-[6px] px-3.5 py-2 flex items-center gap-1.5 hover:opacity-85 transition-opacity"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                  Save filters
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Load error */}
      {loadError && (
        <div className="mt-8 rounded-[6px] border border-accent-line bg-accent-faint border-l-[3px] border-l-accent px-4 py-3 text-[14px] text-accent-dark">
          {`Couldn't load courses:`} {loadError}. Please refresh to try again.
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="mt-8 flex flex-col gap-2.5" aria-live="polite">
          <p className={`${EYEBROW} text-ink-faint`}>Loading courses…</p>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[92px] rounded-[6px] border border-line bg-surface animate-pulse" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
      )}

      {/* Results */}
      {!isLoading && !loadError && (
        <section aria-label="Results" className="mt-10">
          <div className="flex items-baseline justify-between gap-4 mb-4 pb-3 border-b border-line">
            <p className={`${EYEBROW} text-ink-soft`} aria-live="polite">
              {hasFilters
                ? `${results.length.toLocaleString()} of ${total.toLocaleString()} courses`
                : `${total.toLocaleString()} courses`}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {paged.map((course) => {
              const courseKey = `${course.code}-${course.grade}`;
              return (
                <CourseCard
                  key={courseKey}
                  course={course}
                  expanded={expanded === courseKey}
                  onToggle={() => toggleExpand(course)}
                />
              );
            })}
          </div>

          {hasMore && (
            <button
              onClick={() => setPage((p) => p + 1)}
              className="mt-6 w-full h-12 text-[14px] font-medium text-ink bg-surface rounded-[6px] border border-line hover:bg-surface-strong transition-colors"
            >
              Show more ({(results.length - paged.length).toLocaleString()} remaining)
            </button>
          )}

          {results.length === 0 && hasFilters && (
            <div className="text-center py-20 rounded-[10px] border border-dashed border-line">
              <p className="font-display text-[24px] tracking-[-0.02em] text-ink">No courses match your filters</p>
              <p className="text-[14px] text-ink-soft mt-2">Try removing a filter or searching a broader term.</p>
              <button onClick={reset} className="mt-4 text-[14px] text-accent hover:text-accent-dark font-medium link-ink">
                Clear filters
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function SaveFiltersButton({
  filters,
  existingSets,
  onSaved,
}: {
  filters: Filters;
  existingSets: SavedFilterSet[];
  onSaved: (set: SavedFilterSet) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [state, setState] = useState<"idle" | "confirm-duplicate" | "saving" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<SavedFilterSet | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function resetPanel() {
    setState("idle");
    setOpen(false);
    setName("");
    setMakeDefault(false);
    setDuplicate(null);
  }

  async function saveAsNew() {
    const trimmed = name.trim();
    setState("saving");
    setError(null);
    try {
      const res = await fetch("/api/user/filters", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed, filters, isDefault: makeDefault }),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => null);
        throw new Error(b?.error ?? `Failed to save (${res.status})`);
      }
      onSaved((await res.json()) as SavedFilterSet);
      setState("success");
      setTimeout(resetPanel, 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
      setState("error");
    }
  }

  async function renameExisting(target: SavedFilterSet) {
    const trimmed = name.trim();
    setState("saving");
    setError(null);
    try {
      const res = await fetch(`/api/user/filters/${target.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed, isDefault: makeDefault }),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => null);
        throw new Error(b?.error ?? `Failed to save (${res.status})`);
      }
      onSaved((await res.json()) as SavedFilterSet);
      setState("success");
      setTimeout(resetPanel, 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
      setState("error");
    }
  }

  function handleSaveClick() {
    if (!name.trim()) return;
    const dup = existingSets.find((s) => filtersEqual(s.filters, filters));
    if (dup) {
      setDuplicate(dup);
      setMakeDefault(dup.isDefault);
      setState("confirm-duplicate");
      return;
    }
    void saveAsNew();
  }

  const saving = state === "saving";
  const confirmingDuplicate = state === "confirm-duplicate" && duplicate;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-[14px] font-medium text-paper bg-ink rounded-[6px] px-3.5 py-2 flex items-center gap-1.5 hover:opacity-85 transition-opacity"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
        {state === "success" ? "Saved" : "Save filters"}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 bg-paper-pure border border-line rounded-[8px] shadow-soft p-4 animate-slide-down">
          {confirmingDuplicate ? (
            <>
              <p className="text-sm text-ink">
                This matches your saved filter <strong>&ldquo;{duplicate.name}&rdquo;</strong> — rename it to
                &ldquo;{name.trim()}&rdquo;?
              </p>
              <label className="flex items-center gap-2 mt-3 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={makeDefault}
                  onChange={(e) => setMakeDefault(e.target.checked)}
                  disabled={saving}
                />
                {duplicate.isDefault ? "Keep this as my default filter set" : "Make this my default"}
              </label>
              {error && <p className="text-xs text-accent mt-2">{error}</p>}
              <div className="flex items-center gap-2 mt-4 flex-wrap">
                <button
                  onClick={() => renameExisting(duplicate)}
                  disabled={saving}
                  className="text-sm font-medium text-paper bg-ink rounded-[6px] px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? "Saving…" : "Rename existing"}
                </button>
                <button
                  onClick={() => void saveAsNew()}
                  disabled={saving}
                  className="text-sm font-medium text-ink border border-line bg-surface rounded-[6px] px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save as new
                </button>
                <button
                  onClick={() => { setState("idle"); setDuplicate(null); }}
                  disabled={saving}
                  className="text-sm text-ink-soft hover:text-ink"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <label className={`block ${EYEBROW} text-ink-faint mb-2`}>
                Name this filter set
              </label>
              <input
                autoFocus
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSaveClick()}
                disabled={saving}
                placeholder="e.g. Grade 11 Science French"
                className="w-full border border-line bg-paper rounded-[6px] px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-ink disabled:opacity-60"
              />
              <label className="flex items-center gap-2 mt-3 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={makeDefault}
                  onChange={(e) => setMakeDefault(e.target.checked)}
                  disabled={saving}
                />
                Make this my default
              </label>
              {error && <p className="text-xs text-accent mt-2">{error}</p>}
              <div className="flex items-center gap-2 mt-4">
                <button
                  onClick={handleSaveClick}
                  disabled={saving || !name.trim()}
                  className="text-sm font-medium text-paper bg-ink rounded-[6px] px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
                <button onClick={() => setOpen(false)} className="text-sm text-ink-soft hover:text-ink">
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ChipGroup({
  label,
  options,
  selected,
  onToggle,
  formatOption,
}: {
  label: string;
  options: { value: string; count: number }[];
  selected: string[];
  onToggle: (value: string) => void;
  formatOption?: (v: string) => string;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className={`${EYEBROW} text-ink-faint w-[78px] shrink-0`}>
        {label}
      </span>
      {options.map((o) => {
        const active = selected.includes(o.value);
        return (
          <button
            key={o.value}
            onClick={() => onToggle(o.value)}
            aria-pressed={active}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[14px] border transition-colors duration-150 cursor-pointer ${
              active
                ? "bg-ink text-paper border-ink"
                : "bg-paper-pure text-ink border-line hover:bg-surface-strong"
            }`}
          >
            {formatOption ? formatOption(o.value) : o.value}
            {active && (
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-70 shrink-0">
                <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}

function pluralLabel(label: string): string {
  if (label.endsWith("s")) return label;
  if (label.endsWith("y")) return label.slice(0, -1) + "ies";
  return label + "s";
}

function MultiSelectDropdown({
  label,
  selected,
  options,
  onToggle,
  onClear,
  formatOption,
}: {
  label: string;
  selected: string[];
  options: { value: string; count: number }[];
  onToggle: (value: string) => void;
  onClear: () => void;
  formatOption?: (v: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const hasSelection = selected.length > 0;
  const buttonLabel =
    selected.length === 0
      ? `All ${pluralLabel(label)}`
      : selected.length === 1
      ? (formatOption ? formatOption(selected[0]) : selected[0])
      : `${selected.length} ${pluralLabel(label).toLowerCase()}`;

  return (
    <div ref={ref} className="relative">
      <div className={`flex items-stretch rounded-[6px] border overflow-hidden transition-all duration-150 ${
        hasSelection
          ? "bg-paper-pure border-ink"
          : "bg-paper-pure border-line hover:border-ink-faint"
      }`}>
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex-1 min-w-0 px-3.5 h-11 text-sm text-left flex items-center gap-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
        >
          <span className={`flex-1 truncate text-[14px] ${hasSelection ? "text-ink font-semibold" : "text-ink-soft"}`}>
            {buttonLabel}
          </span>
          <svg
            className={`w-4 h-4 flex-shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""} ${hasSelection ? "text-ink" : "text-ink-faint"}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {hasSelection && (
          <button
            onClick={onClear}
            aria-label={`Clear ${label} filter`}
            className="px-3 flex items-center border-l border-line text-ink-faint hover:text-accent hover:bg-accent-faint transition-colors cursor-pointer"
          >
            <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
              <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={label}
          className="absolute z-30 mt-2 w-full max-h-72 overflow-y-auto bg-paper-pure border border-line rounded-[8px] shadow-soft py-1 animate-slide-down"
        >
          {options.map((o) => {
            const checked = selected.includes(o.value);
            return (
              <label
                key={o.value}
                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-surface cursor-pointer group transition-colors"
              >
                <span
                  className={`w-[18px] h-[18px] flex-shrink-0 rounded-[4px] border-[1.5px] flex items-center justify-center transition-all duration-100 ${
                    checked
                      ? "bg-ink border-ink"
                      : "bg-paper-pure border-line group-hover:border-ink-faint"
                  }`}
                >
                  {checked && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1.5 3.5L3.75 6L8.5 1.5" stroke="var(--paper)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(o.value)}
                  className="sr-only"
                />
                <span className="text-[14px] text-ink flex-1 leading-snug">
                  {formatOption ? formatOption(o.value) : o.value}
                </span>
                <span className="font-mono text-[12px] text-ink-faint tabular-nums">{o.count.toLocaleString()}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CourseCard({
  course, expanded, onToggle,
}: {
  course: CourseListItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const description = (course.publishedDescription ?? "").trim();
  const tone = CATEGORY_TONE[course.category] ?? "tone-blue";

  return (
    <article
      className={`group/card rounded-[6px] border border-line bg-paper-pure overflow-hidden transition-[box-shadow,border-color] duration-200 ${
        expanded ? "shadow-soft border-l-[3px] border-l-accent" : "hover:border-ink-faint"
      }`}
    >
      {/* Header — the whole row toggles; the button is the accessible control */}
      <div
        onClick={onToggle}
        className="flex items-start gap-4 sm:gap-6 px-5 sm:px-6 py-5 cursor-pointer"
      >
        <div className="flex-1 min-w-0 flex flex-col gap-2.5">
          <span className="font-mono text-[12.5px] tracking-[0.02em] text-accent">
            {course.code} · grade {course.grade}{course.credits ? ` · ${course.credits} cr` : ""}
          </span>
          <p className="font-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.015em] leading-[1.2] text-ink">
            {course.title}
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <span className={`${tone} chip-tone text-[12.5px] font-medium px-2 py-[3px] rounded-[4px]`}>
              {course.category}
            </span>
            {course.subject && (
              <span className="text-[13px] text-ink-soft">{course.subject}</span>
            )}
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          aria-label="Toggle details"
          aria-expanded={expanded}
          className="flex-shrink-0 w-9 h-9 flex items-center justify-center border border-line bg-surface rounded-[6px] text-ink-soft hover:bg-surface-strong hover:text-ink transition-colors"
        >
          <span className={`inline-flex transition-transform duration-200 ease-in-out ${expanded ? "rotate-0" : "rotate-180"}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </span>
        </button>
      </div>

      {/* Detail panel */}
      {expanded && (
        <div className="border-t border-line bg-paper px-5 sm:px-6 py-6 flex flex-col gap-6 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] gap-6 sm:gap-9">
            <div className="flex flex-col gap-5">
              <DetailField label="Category" value={course.category} />
              <div className="flex flex-col gap-1.5">
                <span className={`${EYEBROW} text-ink-faint`}>Subject</span>
                <span className="text-[16px] text-ink">{course.subject ?? "—"}</span>
                {course.subCategory && (
                  <div className="mt-2.5 pl-3.5 border-l-2 border-line flex flex-col gap-1">
                    <span className={`${EYEBROW} text-ink-faint`}>Sub-category</span>
                    <span className="text-[15px] text-ink-soft">{course.subCategory}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <DetailField label="Language" value={course.language} />
              <DetailField label="Grad requirement" value={course.gradRequirement} />
            </div>
          </div>

          {description.length > 0 && (
            <div className="border-t border-line pt-5 flex flex-col gap-2">
              <span className={`${EYEBROW} text-ink-faint`}>Published description</span>
              <p className="text-[15.5px] leading-[1.65] text-ink whitespace-pre-line text-pretty max-w-[75ch]">{description}</p>
            </div>
          )}

          <CopyBar course={course} />
        </div>
      )}
    </article>
  );
}

/** Mono citation line + Copy button, for pasting a course into notes or email. */
function CopyBar({ course }: { course: CourseListItem }) {
  const [copied, setCopied] = useState(false);
  const text = [
    course.code,
    course.title,
    `Grade ${course.grade}`,
    course.credits ? `${course.credits} credits` : null,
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

function DetailField({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <span className={`${EYEBROW} text-ink-faint`}>{label}</span>
      <span className="text-[16px] text-ink">{value}</span>
    </div>
  );
}
