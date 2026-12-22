import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { getSessionUser } from "@/lib/auth";

/** Original mark: three stacked bars. */
function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
      <rect x="1" y="13" width="5.5" height="8" rx="1" className="fill-accent" />
      <rect x="8.25" y="7" width="5.5" height="14" rx="1" className="fill-accent opacity-70" />
      <rect x="15.5" y="1" width="5.5" height="20" rx="1" className="fill-ink" />
    </svg>
  );
}

export default async function Header() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-6">
        {/* Full page load on purpose: it resets the search when already on the home page. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="flex items-center gap-2.5">
          <Mark />
          <span className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">
            BC Course Finder
          </span>
        </a>

        <div className="flex items-center gap-2.5 text-sm">
          {/* On phones this link lives under the home page heading and in the footer. */}
          <Link href="/guide" className="hidden sm:block mr-2 px-2 py-2 text-[15px] font-medium text-ink link-ink">
            How credits work
          </Link>
          {user ? (
            <>
              <a
                href="/profile"
                aria-label="Your profile"
                className="w-9 h-9 rounded-[6px] bg-ink text-paper flex items-center justify-center text-sm font-semibold font-mono hover:opacity-85 transition-opacity shrink-0"
              >
                {(user.email ?? user.userId)[0].toUpperCase()}
              </a>
              <SignOutButton redirectUrl="/">
                <button
                  type="button"
                  className="font-medium text-ink border border-line bg-surface rounded-[6px] px-3.5 py-2 hover:bg-surface-strong transition-colors"
                >
                  Log out
                </button>
              </SignOutButton>
            </>
          ) : (
            <Link
              href="/login"
              className="font-medium text-paper bg-ink rounded-[6px] px-4 py-2 hover:opacity-85 transition-opacity"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
