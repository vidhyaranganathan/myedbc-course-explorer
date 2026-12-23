import Link from "next/link";

export default function SharedFilterPage({ params }: { params: { token: string } }) {
  void params;

  return (
    <div className="min-h-[calc(100vh-3rem)] bg-paper flex items-center justify-center px-4">
      <div className="bg-paper-pure border border-line rounded-xl shadow-sm p-8 w-full max-w-md">

        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-lg bg-surface flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-ink-soft" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </div>
          <div>
            <p className="text-xs text-ink-faint font-medium uppercase tracking-wide">Shared filter set</p>
            <p className="text-base font-bold text-ink">—</p>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface px-4 py-3 mb-6">
          <p className="text-xs text-ink-faint font-semibold uppercase tracking-wide mb-2">Filters</p>
          <p className="text-sm text-ink-soft">Filter details will appear here.</p>
        </div>

        <button
          disabled
          className="w-full bg-ink text-paper rounded-lg py-2.5 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Load these filters
        </button>

        <p className="text-xs text-ink-faint text-center mt-4">
          Shared via{" "}
          <Link href="/" className="text-ink font-medium hover:underline">
            BC Course Finder
          </Link>
        </p>

      </div>
    </div>
  );
}
