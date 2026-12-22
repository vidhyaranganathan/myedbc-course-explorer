"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ASSESSMENTS,
  CREDITS_TO_GRADUATE,
  ELECTIVE_CREDITS,
  GRADE_12_CREDITS,
  emptyPlan,
  evaluatePlan,
  type PlanEntry,
  type Progress,
  type RequirementProgress,
} from "@/lib/plan";
import { updatePlan, usePlan } from "@/lib/use-plan";

const BUTTON = "inline-flex items-center justify-center h-11 rounded-[8px] px-5 text-[15px] font-medium transition-[opacity,background-color]";

function changeEntry(id: string, change: Partial<PlanEntry>) {
  updatePlan((p) => ({ ...p, entries: p.entries.map((e) => (e.id === id ? { ...e, ...change } : e)) }));
}

export default function MyCredits() {
  const { plan, saved } = usePlan();
  const progress = evaluatePlan(plan);
  const isEmpty = plan.entries.length === 0;

  function clearAll() {
    if (window.confirm("Remove every course and assessment from this list?")) updatePlan(() => emptyPlan);
  }

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="font-display text-[32px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.025em]">My credits</h1>
          <p className="mt-3 text-[16px] sm:text-[18px] leading-[1.5] text-ink-soft max-w-[62ch]">
            Add the courses you have finished or plan to take, and see what is left to graduate.
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Link href="/" className={`${BUTTON} bg-ink text-paper hover:opacity-85`}>Find courses to add</Link>
          {!isEmpty && (
            <button onClick={() => window.print()} className={`${BUTTON} border border-line bg-paper-pure hover:bg-surface`}>Print</button>
          )}
        </div>
      </header>

      {!saved && (
        <p role="alert" className="mt-6 rounded-[8px] border border-accent-line bg-accent-faint px-4 py-3 text-[15px] text-accent-dark">
          Your browser is blocking storage, so this list will be lost when you close the page. Print it if you need a copy.
        </p>
      )}

      <section aria-label="Summary" className="mt-8 rounded-[8px] border border-line bg-paper-pure p-5 sm:p-7">
        <p className="text-[16px]">
          <strong className="font-display text-[34px] sm:text-[40px] font-semibold tracking-[-0.02em]">{progress.total.done}</strong>{" "}
          of {CREDITS_TO_GRADUATE} credits done
          {progress.total.planned > 0 && <span className="text-ink-soft">, {progress.total.planned} more planned</span>}
        </p>
        <Bar progress={progress.total} goal={CREDITS_TO_GRADUATE} label="Total credits" tall />
        <div className="mt-6 grid sm:grid-cols-3 gap-x-8 gap-y-5">
          <SmallGoal label="Grade 12 credits" progress={progress.grade12} goal={GRADE_12_CREDITS} />
          <SmallGoal label="Elective credits" progress={progress.electives} goal={ELECTIVE_CREDITS} />
          <SmallGoal label="Provincial assessments" progress={{ done: progress.assessmentsDone, planned: 0 }} goal={ASSESSMENTS.length} />
        </div>
        {progress.complete && (
          <p className="tone-green chip-tone mt-6 rounded-[8px] px-4 py-3 text-[15px]">
            This list meets every requirement. Ask your school counsellor to confirm it against your official record.
          </p>
        )}
      </section>

      <div className="mt-10 grid lg:grid-cols-2 gap-x-12 gap-y-12 items-start">
        <section aria-labelledby="required-heading">
          <h2 id="required-heading" className="font-display text-[26px] font-semibold tracking-[-0.02em]">What you need</h2>
          <ul className="mt-3 border-t border-line">
            {progress.requirements.map((r) => <RequirementRow key={r.requirement.id} row={r} />)}
          </ul>

          <h3 className="mt-8 text-[16px] font-semibold">Provincial assessments</h3>
          <p className="mt-1 text-[14.5px] text-ink-soft">Tick the ones you have written.</p>
          <div className="mt-2 flex flex-col">
            {ASSESSMENTS.map((a) => (
              <label key={a.id} className="flex items-center gap-3 min-h-11 text-[15px] cursor-pointer">
                <input
                  type="checkbox"
                  className="w-[18px] h-[18px] accent-ink"
                  checked={plan.assessments.includes(a.id)}
                  onChange={(e) => {
                    const on = e.target.checked;
                    updatePlan((p) => ({
                      ...p,
                      assessments: on ? [...p.assessments, a.id] : p.assessments.filter((x) => x !== a.id),
                    }));
                  }}
                />
                {a.label}
              </label>
            ))}
          </div>
        </section>

        <section aria-labelledby="courses-heading">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="courses-heading" className="font-display text-[26px] font-semibold tracking-[-0.02em]">Your courses</h2>
            {!isEmpty && (
              <button onClick={clearAll} className="py-1 text-[14px] text-ink-soft hover:text-ink link-ink print:hidden">Clear all</button>
            )}
          </div>
          {isEmpty ? (
            <p className="mt-3 rounded-[8px] border border-dashed border-line px-5 py-8 text-[15px] leading-[1.6] text-ink-soft">
              Nothing here yet. <Link href="/" className="link-ink font-medium text-ink">Search for a course</Link> and press
              &ldquo;Add to my credits&rdquo;, or type one in below.
            </p>
          ) : (
            <ul className="mt-3 border-t border-line">
              {[...plan.entries]
                .sort((a, b) => Number(a.grade) - Number(b.grade) || a.title.localeCompare(b.title))
                .map((e) => <CourseRow key={e.id} entry={e} />)}
            </ul>
          )}
          <AddOwnCourse />
        </section>
      </div>

      <p className="mt-12 max-w-[75ch] text-[14.5px] leading-[1.6] text-ink-soft">
        This list is saved in this browser only. It does not follow you to another device, and anyone using this computer can see it.
        It is a planning aid for the regular BC Certificate of Graduation (Dogwood), not an official record. It cannot tell when two
        courses overlap and only one earns credit. Different rules apply to adult, international, French Immersion and
        Francophone students. <Link href="/guide" className="link-ink text-ink">How credits work</Link>
      </p>
    </div>
  );
}

function Bar({ progress, goal, label, tall }: { progress: Progress; goal: number; label: string; tall?: boolean }) {
  const done = Math.min(100, (progress.done / goal) * 100);
  const planned = Math.min(100 - done, (progress.planned / goal) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={goal}
      aria-valuenow={Math.min(goal, progress.done)}
      aria-valuetext={`${progress.done} of ${goal} done${progress.planned ? `, ${progress.planned} planned` : ""}`}
      className={`mt-2 flex w-full overflow-hidden rounded-full bg-surface-strong ${tall ? "h-3" : "h-2"}`}
    >
      <div className="bg-done transition-[width] duration-300" style={{ width: `${done}%` }} />
      <div className="bg-planned transition-[width] duration-300" style={{ width: `${planned}%` }} />
    </div>
  );
}

function SmallGoal({ label, progress, goal }: { label: string; progress: Progress; goal: number }) {
  return (
    <div>
      <p className="flex justify-between gap-3 text-[15px]">
        <span>{label}</span>
        <span className="tabular-nums text-ink-soft">{progress.done} of {goal}</span>
      </p>
      <Bar progress={progress} goal={goal} label={label} />
    </div>
  );
}

function RequirementRow({ row }: { row: RequirementProgress }) {
  const { requirement, done, planned, entries } = row;
  const missing = requirement.credits - done - planned;
  const isDone = done >= requirement.credits;

  return (
    <li className="flex items-start gap-3 border-b border-line py-3">
      <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${isDone ? "bg-done border-transparent text-paper" : missing === 0 ? "bg-planned border-transparent" : "border-ink-faint"}`}>
        {isDone && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1.5 3.5L3.75 6L8.5 1.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15.5px] font-medium">{requirement.label}</p>
        {entries.length > 0 ? (
          <p className="mt-0.5 text-[14px] text-ink-soft">{entries.map((e) => e.title).join(", ")}</p>
        ) : (
          requirement.overlaps && <p className="mt-0.5 text-[14px] text-ink-soft">Can be a course that also meets another requirement</p>
        )}
      </div>
      <div className="shrink-0 text-right text-[14px]">
        {isDone ? (
          <span className="text-ink-soft">Done</span>
        ) : missing === 0 ? (
          <span className="text-ink-soft">Planned</span>
        ) : (
          <>
            <span className="block text-ink-soft">{missing} credits left</span>
            <Link
              href={`/?requirement=${requirement.id}`}
              aria-label={`Find ${requirement.label} courses`}
              className="inline-block py-1 font-medium text-accent hover:text-accent-dark link-ink print:hidden"
            >
              Find courses
            </Link>
          </>
        )}
      </div>
    </li>
  );
}

function CourseRow({ entry }: { entry: PlanEntry }) {
  return (
    <li className="border-b border-line py-3.5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15.5px] font-medium leading-snug">{entry.title}</p>
        <button
          onClick={() => updatePlan((p) => ({ ...p, entries: p.entries.filter((e) => e.id !== entry.id) }))}
          aria-label={`Remove ${entry.title}`}
          className="shrink-0 -mt-1 px-1 py-1 text-[14px] text-ink-soft hover:text-accent link-ink print:hidden"
        >
          Remove
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-ink-soft">
        <div role="group" aria-label={`Status of ${entry.title}`} className="inline-flex rounded-[6px] border border-line bg-paper-pure p-0.5">
          {(["planned", "done"] as const).map((status) => (
            <button
              key={status}
              onClick={() => changeEntry(entry.id, { status })}
              aria-pressed={entry.status === status}
              className={`h-9 rounded-[5px] px-3 text-[14px] ${entry.status === status ? "bg-ink text-paper font-medium" : "text-ink-soft hover:text-ink"}`}
            >
              {status === "done" ? "Done" : "Planned"}
            </button>
          ))}
        </div>
        <span>Grade {entry.grade}</span>
        {entry.creditOptions.length > 1 ? (
          <label className="flex items-center gap-2">
            Credits
            <select
              value={entry.credits}
              onChange={(e) => changeEntry(entry.id, { credits: Number(e.target.value) })}
              aria-label={`Credits for ${entry.title}`}
              className="h-9 rounded-[6px] border border-line bg-paper-pure px-2 text-ink"
            >
              {entry.creditOptions.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        ) : (
          <span>{entry.credits} {entry.credits === 1 ? "credit" : "credits"}</span>
        )}
      </div>
    </li>
  );
}

const FIELD = "h-11 rounded-[6px] border border-line bg-paper-pure px-3 text-[15px] text-ink";

function AddOwnCourse() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState("10");
  const [credits, setCredits] = useState("4");

  function submit(e: FormEvent) {
    e.preventDefault();
    const name = title.trim();
    if (!name) return;
    updatePlan((p) => ({
      ...p,
      entries: [
        ...p.entries,
        {
          id: `own-${Date.now()}`,
          code: null,
          title: name,
          grade,
          credits: Number(credits),
          creditOptions: [1, 2, 3, 4],
          gradRequirement: null,
          status: "planned",
        },
      ],
    }));
    setTitle("");
    setOpen(false);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mt-4 py-1 text-[15px] font-medium text-ink link-ink print:hidden">
        Add a course that is not on this site
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 rounded-[8px] bg-surface p-4 print:hidden">
      <p className="text-[14.5px] leading-[1.5] text-ink-soft">
        For example, a course your school board created. It counts as an elective here. Leave out Locally Developed courses,
        because they do not count toward graduation.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 text-[14px] font-medium">
        <label className="col-span-2 flex flex-col gap-1">
          Course name
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={`${FIELD} font-normal`} />
        </label>
        <label className="flex flex-col gap-1">
          Grade
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className={`${FIELD} font-normal`}>
            {["10", "11", "12"].map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Credits
          <select value={credits} onChange={(e) => setCredits(e.target.value)} className={`${FIELD} font-normal`}>
            {["1", "2", "3", "4"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button type="submit" disabled={!title.trim()} className={`${BUTTON} bg-ink text-paper disabled:opacity-50`}>Add course</button>
        <button type="button" onClick={() => setOpen(false)} className="text-[15px] text-ink-soft hover:text-ink">Cancel</button>
      </div>
    </form>
  );
}
