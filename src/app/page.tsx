"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import type { CourseListItem } from "@/lib/types";
import {
  emptyFilters,
  filterCourses,
  filtersEqual,
  filtersFromParams,
  filtersToParams,
  getFilterOptions,
  sortCourses,
  sortFromParams,
  type Filters,
  type SortKey,
} from "@/lib/search";
import { formatSubject, formatTitle } from "@/lib/display";
import { requirementLabel } from "@/lib/requirements";
import type { SavedFilterSet } from "@/lib/user-types";
import CourseCard from "@/components/courses/CourseCard";
import FilterPanel, { type FilterKey } from "@/components/courses/FilterPanel";
import SaveFiltersButton from "@/components/courses/SaveFiltersButton";

const PAGE_SIZE = 50;
const URL_SYNC_DELAY_MS = 250;

const FILTER_KEYS: FilterKey[] = ["requirements", "grades", "subjects", "categories", "languages", "credits"];

function chipLabel(key: FilterKey, value: string): string {
  if (key === "grades") return `Grade ${value}`;
  if (key === "credits") return `${value} ${value === "1" ? "credit" : "credits"}`;
  if (key === "subjects") return formatSubject(value);
  if (key === "requirements") return requirementLabel(value);
  return value;
}

export default function Home() {
  const [courses, setCourses] = useState<CourseListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState<SortKey>("best");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  // Small screens only: the filter panel is always visible from the lg breakpoint up.
  const [showFilters, setShowFilters] = useState(false);
  // undefined = loading
  const [isSignedIn, setIsSignedIn] = useState<boolean | undefined>(undefined);
  const [savedSets, setSavedSets] = useState<SavedFilterSet[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  // The query string the page was opened with, captured before the URL sync below rewrites it.
  const initialParams = useRef<URLSearchParams | null>(null);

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
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    initialParams.current ??= params;
    fetch("/api/courses")
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load courses (${r.status})`);
        return r.json();
      })
      .then((data: CourseListItem[]) => {
        if (cancelled) return;
        const fromUrl = filtersFromParams(params);
        if (!filtersEqual(fromUrl, emptyFilters)) setFilters(fromUrl);
        setSort(sortFromParams(params));
        setCourses(data.map((c) => ({ ...c, title: formatTitle(c) })));
      })
      .catch((e: Error) => {
        if (!cancelled) setLoadError(e.message);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    fetch("/api/user/filters")
      .then((r) => (r.ok ? r.json() : []))
      .then((sets: SavedFilterSet[]) => {
        if (cancelled) return;
        setSavedSets(sets);
        const params = initialParams.current ?? new URLSearchParams();
        const loadId = params.get("loadFilterSet");
        const requested = loadId ? sets.find((s) => s.id === loadId) : undefined;
        if (requested) {
          setFilters(requested.filters);
          return;
        }
        // A default set must not replace a shared link's filters, or anything already typed.
        const fallback = loadId ? undefined : sets.find((s) => s.isDefault);
        if (fallback && filtersEqual(filtersFromParams(params), emptyFilters)) {
          setFilters((cur) => (filtersEqual(cur, emptyFilters) ? fallback.filters : cur));
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isSignedIn]);

  // Mirror filters into the URL so a search survives refresh and can be shared.
  useEffect(() => {
    if (!courses) return;
    const timer = setTimeout(() => {
      const params = filtersToParams(filters, sort, new URLSearchParams(window.location.search));
      params.delete("loadFilterSet");
      const search = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`);
    }, URL_SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [courses, filters, sort]);

  const filterOptions = useMemo(() => {
    const all = courses ?? [];
    const facet = (key: FilterKey) => getFilterOptions(filterCourses(all, { ...filters, [key]: [] }))[key];
    return {
      grades: facet("grades"),
      categories: facet("categories"),
      languages: facet("languages"),
      subjects: facet("subjects"),
      credits: facet("credits"),
      requirements: facet("requirements"),
    };
  }, [courses, filters]);
  const results = useMemo(
    () => sortCourses(filterCourses(courses ?? [], filters), sort, filters.query),
    [courses, filters, sort]
  );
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

  /** Back to the first page, and to the top of the list if it was scrolled past. */
  function restartList() {
    setPage(0);
    setExpanded(null);
    if ((resultsRef.current?.getBoundingClientRect().top ?? 0) < 0) {
      resultsRef.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
    }
  }

  function updateFilters(next: (f: Filters) => Filters) {
    setFilters(next);
    restartList();
  }

  function toggleFilter(key: FilterKey, value: string) {
    updateFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));
  }

  function reset() {
    updateFilters(() => emptyFilters);
  }

  const activeChips = FILTER_KEYS.flatMap((key) => filters[key].map((value) => ({ key, value })));
  const hasFilters = filters.query !== "" || activeChips.length > 0;
  const isLoading = courses === null && !loadError;
  const total = courses?.length ?? 0;

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12">
      <header>
        <h1 className="font-display text-[32px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.025em] text-ink text-balance">
          Find your BC high school courses
        </h1>
        <p className="mt-3 text-[16px] sm:text-[18px] leading-[1.5] text-ink-soft max-w-[62ch] text-pretty">
          {courses ? `Search ${total.toLocaleString()} courses` : "Search courses"} for grades 10 to 12 in the 2023 Graduation Program.{" "}
          <Link href="/guide" className="link-ink whitespace-nowrap font-medium text-ink">See how credits work</Link>
        </p>
      </header>

      {/* Search stays in reach while scrolling, just under the site header. */}
      <div className="sticky top-0 sm:top-16 z-30 -mx-5 px-5 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 mt-3 sm:mt-4 py-3 bg-paper flex gap-2">
        <div className="relative flex-1 min-w-0">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-ink-soft pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={searchRef}
            type="text"
            enterKeyHint="search"
            value={filters.query}
            onChange={(e) => {
              const query = e.target.value;
              updateFilters((f) => ({ ...f, query }));
            }}
            placeholder={'Try "math 11", "biology" or a course code'}
            disabled={isLoading || !!loadError}
            aria-label="Search courses"
            className="w-full pl-11 pr-12 h-[52px] rounded-[8px] border border-ink-faint bg-paper-pure text-[16px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/10 transition-[border-color,box-shadow] disabled:opacity-60"
          />
          {filters.query ? (
            <button
              onClick={() => {
                updateFilters((f) => ({ ...f, query: "" }));
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-[6px] text-ink-soft hover:text-ink"
            >
              <CrossIcon />
            </button>
          ) : (
            <kbd aria-hidden="true" className="hidden lg:flex absolute right-3.5 top-1/2 -translate-y-1/2 h-6 min-w-6 px-1.5 items-center justify-center rounded-[4px] border border-line bg-surface font-mono text-[12px] text-ink-soft">
              /
            </kbd>
          )}
        </div>
        <button
          onClick={() => {
            setShowFilters((s) => !s);
            resultsRef.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
          }}
          aria-expanded={showFilters}
          aria-controls="filter-panel"
          className="lg:hidden shrink-0 h-[52px] px-4 rounded-[8px] border border-ink-faint bg-paper-pure text-[15px] font-medium text-ink"
        >
          Filters{activeChips.length > 0 && ` (${activeChips.length})`}
        </button>
      </div>

      <section ref={resultsRef} className="mt-3 sm:mt-5 scroll-mt-[84px] sm:scroll-mt-[150px] lg:grid lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-10 lg:items-start">
        <aside
          id="filter-panel"
          aria-label="Filters"
          className={`${showFilters ? "block" : "hidden"} lg:block mb-8 lg:mb-0 lg:sticky lg:top-[150px] lg:max-h-[calc(100vh-166px)] lg:overflow-y-auto lg:p-1 lg:-m-1`}
        >
          {courses && (
            <FilterPanel
              filters={filters}
              options={filterOptions}
              onToggle={toggleFilter}
              onClear={(key) => updateFilters((f) => ({ ...f, [key]: [] }))}
            />
          )}
          <button
            onClick={() => {
              setShowFilters(false);
              resultsRef.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
            }}
            className="lg:hidden sticky bottom-4 mt-6 w-full h-12 rounded-[8px] bg-ink text-paper text-[15px] font-medium shadow-soft"
          >
            Show {results.length.toLocaleString()} {results.length === 1 ? "course" : "courses"}
          </button>
        </aside>

        <div className="min-w-0">
          {loadError && (
            <div role="alert" className="rounded-[8px] border border-accent-line bg-accent-faint px-4 py-3 text-[15px] text-accent-dark">
              {`Couldn't load courses:`} {loadError}. Please refresh to try again.
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col gap-2.5" aria-live="polite">
              <p className="text-[15px] text-ink-soft">Loading courses…</p>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[120px] rounded-[8px] border border-line bg-surface animate-pulse" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
          )}

          {courses && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 min-h-10">
                <h2 className="text-[16px] font-semibold text-ink" aria-live="polite">
                  {hasFilters
                    ? `${results.length.toLocaleString()} of ${total.toLocaleString()} courses`
                    : `${total.toLocaleString()} courses`}
                </h2>
                <label className="flex items-center gap-2 text-[14px] text-ink-soft">
                  Sort by
                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value as SortKey);
                      restartList();
                    }}
                    className="h-10 rounded-[6px] border border-line bg-paper-pure px-2.5 text-[14px] text-ink"
                  >
                    <option value="best">Best match</option>
                    <option value="title">Title</option>
                    <option value="grade">Grade</option>
                    <option value="code">Course code</option>
                  </select>
                </label>
              </div>

              {hasFilters && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 animate-fade-in">
                  {activeChips.map(({ key, value }) => (
                    <button
                      key={`${key}:${value}`}
                      onClick={() => toggleFilter(key, value)}
                      aria-label={`Remove ${chipLabel(key, value)} filter`}
                      className="inline-flex items-center gap-2 h-9 px-3 rounded-[6px] bg-surface text-[14px] text-ink hover:bg-surface-strong transition-colors"
                    >
                      {chipLabel(key, value)}
                      <CrossIcon />
                    </button>
                  ))}
                  <button onClick={reset} className="h-9 px-1.5 text-[14px] font-medium text-accent hover:text-accent-dark link-ink">
                    Clear all filters
                  </button>
                  <div className="ml-auto flex flex-wrap items-center gap-2.5">
                    {activeSet && (
                      <span className="inline-flex items-center gap-2 text-[14px] text-ink-soft">
                        <span>Viewing: {activeSet.name}</span>
                        {activeSet.isDefault && (
                          <span className="tone-red chip-tone rounded-[4px] px-1.5 py-0.5 text-[12px] font-medium">Default</span>
                        )}
                      </span>
                    )}
                    {isSignedIn ? (
                      <SaveFiltersButton filters={filters} existingSets={savedSets} onSaved={upsertSavedSet} />
                    ) : (
                      <Link href="/login" className="inline-flex items-center h-9 px-3.5 rounded-[6px] border border-line text-[14px] font-medium text-ink hover:border-ink-faint transition-colors">
                        Save filters
                      </Link>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-3.5 flex flex-col gap-2.5">
                {paged.map((course) => {
                  const key = `${course.code}-${course.grade}`;
                  return (
                    <CourseCard
                      key={key}
                      course={course}
                      query={filters.query}
                      expanded={expanded === key}
                      onToggle={() => setExpanded((cur) => (cur === key ? null : key))}
                    />
                  );
                })}
              </div>

              {hasMore && (
                <button
                  onClick={() => setPage((p) => p + 1)}
                  className="mt-6 w-full h-12 text-[15px] font-medium text-ink bg-surface rounded-[8px] border border-line hover:bg-surface-strong transition-colors"
                >
                  Show more ({(results.length - paged.length).toLocaleString()} remaining)
                </button>
              )}

              {results.length === 0 && hasFilters && (
                <div className="text-center px-5 py-16 rounded-[8px] border border-dashed border-line">
                  <p className="font-display text-[24px] tracking-[-0.02em] text-ink">No courses match your filters</p>
                  <p className="text-[15px] text-ink-soft mt-2">
                    {activeChips.length > 0 ? "Remove a filter above, or try fewer words." : "Check the spelling, or try fewer words."}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[15px] font-medium">
                    {filters.query.trim() !== "" && activeChips.length > 0 && (
                      <button
                        onClick={() => updateFilters((f) => ({ ...emptyFilters, query: f.query }))}
                        className="text-accent hover:text-accent-dark link-ink"
                      >
                        Search without filters
                      </button>
                    )}
                    <button onClick={reset} className="text-accent hover:text-accent-dark link-ink">Clear filters</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function CrossIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 8 8" fill="none" aria-hidden="true">
      <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}
