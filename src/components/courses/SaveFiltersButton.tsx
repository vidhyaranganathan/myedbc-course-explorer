"use client";

import { useEffect, useRef, useState } from "react";
import { filtersEqual, type Filters } from "@/lib/search";
import type { SavedFilterSet } from "@/lib/user-types";

export default function SaveFiltersButton({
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
        className="text-[14px] font-medium text-paper bg-ink rounded-[6px] px-3.5 h-9 flex items-center gap-1.5 hover:opacity-85 transition-opacity"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
        {state === "success" ? "Saved" : "Save filters"}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2.5rem)] bg-paper-pure border border-line rounded-[8px] shadow-soft p-4 animate-slide-down">
          {confirmingDuplicate ? (
            <>
              <p className="text-sm text-ink">
                This matches your saved filter <strong>&ldquo;{duplicate.name}&rdquo;</strong>. Rename it to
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
              <label htmlFor="filter-set-name" className="block eyebrow text-ink-faint mb-2">
                Name this filter set
              </label>
              <input
                id="filter-set-name"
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
