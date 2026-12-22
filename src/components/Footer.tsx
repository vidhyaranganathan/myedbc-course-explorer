import Link from "next/link";

export default function Footer() {
  return (
    <footer className="print:hidden mt-16 sm:mt-24 border-t border-line bg-surface">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14 flex flex-col gap-5">
        <p className="font-display text-[24px] tracking-[-0.02em] text-ink">BC Course Finder</p>
        <p className="text-[15px] leading-relaxed text-ink-soft max-w-[780px]">
          Course data sourced from the BC Ministry of Education course registry, 2023 Graduation
          Program, grades 10–12. This site is not an official Ministry publication. Confirm course
          availability with your school.
        </p>
        <Link href="/guide" className="link-ink self-start py-1 text-[15px] font-medium text-ink">How credits work</Link>
      </div>
    </footer>
  );
}
