"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { emptyFilters, EXTERNAL_CATEGORY, type Filters } from "@/lib/search";
import { REQUIREMENTS } from "@/lib/requirements";

/** Searches that find a recognizable group within the external credential courses. */
const EXTERNAL_GROUPS = [
  { label: "AP", query: "AP" },
  { label: "IB", query: "IB" },
  { label: "College", query: "college" },
  { label: "University", query: "university" },
  { label: "Trades", query: "trades" },
  { label: "Music", query: "music" },
  { label: "Languages", query: "language" },
  { label: "Sport", query: "sport" },
  { label: "See all", query: "" },
];

const CARD = "w-full flex items-center gap-4 p-4 sm:p-5 text-left";
const CARD_BOX = "rounded-[8px] border border-line bg-paper-pure transition-colors hover:border-ink-faint";

/** What the home page shows until someone searches or picks a filter. */
export default function StartingPoints({ onStart, onBrowse }: { onStart: (filters: Filters) => void; onBrowse: () => void }) {
  const [open, setOpen] = useState<"requirement" | "external" | null>(null);
  const toggle = (id: "requirement" | "external") => setOpen((cur) => (cur === id ? null : id));

  return (
    <div className="max-w-[820px]">
      <h2 className="font-display text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em]">Not sure where to start?</h2>
      <div className="mt-4 flex flex-col gap-2.5">
        <Link href="/credits" className={`${CARD} ${CARD_BOX}`}>
          <CardText title="What do I still need to graduate?" detail="Track finished and planned courses" />
          <Arrow className="-rotate-90" />
        </Link>

        <ExpandingCard
          id="requirement"
          title="Find courses for a requirement"
          detail="Such as Math 10, Science 11 or 12, or Career-Life Education"
          open={open === "requirement"}
          onToggle={() => toggle("requirement")}
        >
          {REQUIREMENTS.map((r) => (
            <Choice key={r.id} onClick={() => onStart({ ...emptyFilters, requirements: [r.id] })}>{r.label}</Choice>
          ))}
        </ExpandingCard>

        <ExpandingCard
          id="external"
          title="Earn credits beyond regular classes"
          detail="AP, IB, college courses, trades, music exams and more"
          open={open === "external"}
          onToggle={() => toggle("external")}
          footer={<Link href="/guide#external" className="link-ink text-[15px] font-medium text-ink">How external credits work</Link>}
        >
          {EXTERNAL_GROUPS.map((g) => (
            <Choice key={g.label} onClick={() => onStart({ ...emptyFilters, query: g.query, categories: [EXTERNAL_CATEGORY] })}>{g.label}</Choice>
          ))}
        </ExpandingCard>
      </div>
      <button onClick={onBrowse} className="mt-5 py-1 text-[15px] font-medium text-ink link-ink">Browse all school courses</button>
    </div>
  );
}

function ExpandingCard({
  id, title, detail, open, onToggle, footer, children,
}: {
  id: string;
  title: string;
  detail: string;
  open: boolean;
  onToggle: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={CARD_BOX}>
      <button onClick={onToggle} aria-expanded={open} aria-controls={`start-${id}`} className={`${CARD} cursor-pointer`}>
        <CardText title={title} detail={detail} />
        <Arrow className={open ? "rotate-180" : ""} />
      </button>
      <div id={`start-${id}`} hidden={!open} className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div role="group" aria-label={title} className="flex flex-wrap gap-2">{children}</div>
        {footer && <p className="mt-4">{footer}</p>}
      </div>
    </div>
  );
}

function CardText({ title, detail }: { title: string; detail: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-[17px] font-semibold leading-snug text-ink">{title}</span>
      <span className="mt-1 block text-[15px] leading-snug text-ink-soft">{detail}</span>
    </span>
  );
}

function Choice({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="min-h-11 rounded-[6px] border border-line bg-surface px-3.5 py-2 text-left text-[15px] text-ink hover:bg-surface-strong transition-colors cursor-pointer">
      {children}
    </button>
  );
}

function Arrow({ className }: { className: string }) {
  return (
    <svg className={`w-5 h-5 shrink-0 text-ink-soft transition-transform duration-150 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}
