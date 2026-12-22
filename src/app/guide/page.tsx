import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "How credits work | BC Course Finder",
  description: "A plain guide to BC graduation credits and external credentials for students and parents",
};

const GOV = "https://www2.gov.bc.ca/gov/content/education-training/k-12";
const EXTERNAL = `${GOV}/support/graduation/getting-credit-to-graduate/external-credentials`;

// Every claim on this page comes from one of these. Update the date when they are re-checked.
const SOURCES_CHECKED = "December 22, 2026";
const LINKS = {
  directory: `${EXTERNAL}/first-nations-and-organizations-offering-approved-external-credentials`,
  sport: `${EXTERNAL}/external-sport-credentials-program`,
  dualCredit: `${GOV}/support/dual-credit`,
  requirements: `${GOV}/administration/legislation-policy/public-schools/graduation-requirements`,
  otherLearning: `${GOV}/administration/legislation-policy/public-schools/earning-credit-through-equivalency-challenge-external-credentials-post-secondary-credit-and-independent-directed-studies`,
  baa: `${GOV}/administration/legislation-policy/public-schools/board-authority-authorized-courses`,
  indigenous: `${GOV}/support/indigenous-focused-graduation-requirements`,
  ap: `${GOV}/support/graduation/getting-credit-to-graduate/advanced-placement`,
};

const STEPS = [
  { title: "Check that it is approved", body: "Only credentials approved by the Ministry count. Find yours in this site's External Credential list or the Ministry's directory." },
  { title: "Finish it and keep the proof", body: "Save the certificate, exam result or official letter. For sport, ask the provincial sport organization for a verification letter." },
  { title: "Give the proof to your school", body: "Take it to your school counsellor once you are in Grade 10. Credentials earned before Grade 10 can still count." },
  { title: "Check your transcript", body: "The school records a letter grade and percentage, or \"TS\" (Transfer Standing) if there is no grade to convert." },
];

const COURSE_TYPES = [
  { name: "Ministry", what: "The standard BC courses", counts: "Yes, as required courses or electives" },
  { name: "Board Authority Authorized", what: "Local courses approved by a school board", counts: "Yes, as electives. Some also meet the Indigenous-focused requirement, or at Grade 11 the arts or applied skills one" },
  { name: "External Credential", what: "Approved learning done outside the normal school curriculum", counts: "Yes. Some count as required courses, others as electives" },
  { name: "Locally Developed", what: "Courses developed by individual schools", counts: "No, not toward the 28 elective credits" },
];

const OTHER_WAYS = [
  { name: "Advanced Placement (AP)", body: "University-level courses taken in high school. Credit is granted through the external credentials program. Ask your counsellor which ones your district offers." },
  { name: "Dual credit", body: "Post-secondary courses that also count as Grade 12 elective credit. Options depend on your school district." },
  { name: "Course challenge", body: "Already know the material but have no paperwork? You can be assessed for free. You need at least 50% (C-) to pass." },
  { name: "Equivalency", body: "Finished a matching Grade 10, 11 or 12 course outside the BC school system? Your school can review your documents for credit, free of charge." },
  { name: "Independent Directed Studies", body: "Your own project based on a course, planned with a teacher and approved by the principal. Elective credit only, and schools can choose whether to offer it." },
];

export default function GuidePage() {
  return (
    <article className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12">
      <header>
        <h1 className="font-display text-[32px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.025em] text-balance">How credits work</h1>
        <p className="mt-3 text-[16px] sm:text-[18px] leading-[1.5] text-ink-soft max-w-[62ch]">
          A plain guide for students and parents. To graduate in BC you collect credits, and most courses are worth 4.
          Some of those credits can come from things you do outside school.
        </p>
      </header>

      <Section title="What you need to graduate">
        <div className="flex h-14 sm:h-16 max-w-[820px] gap-1 text-[14px] sm:text-[16px] font-medium">
          <div className="flex items-center rounded-l-[8px] bg-ink px-3 sm:px-5 text-paper" style={{ width: "65%" }}>52 required credits</div>
          <div className="flex items-center rounded-r-[8px] border border-line bg-surface-strong px-3 sm:px-5" style={{ width: "35%" }}>28 electives</div>
        </div>
        <ul className="mt-5 max-w-[70ch] list-disc pl-5 flex flex-col gap-2 text-[16px] leading-[1.6] marker:text-ink-faint">
          <li><strong>80 credits</strong> in total, as a minimum.</li>
          <li>At least <strong>16 of them at the Grade 12 level</strong>, including a Language Arts 12 and Career-Life Connections.</li>
          <li><strong>Three provincial assessments</strong>: Grade 10 numeracy, Grade 10 literacy and Grade 12 literacy.</li>
        </ul>
        <details className="mt-5 max-w-[70ch] rounded-[8px] border border-line bg-paper-pure px-4 py-3">
          <summary className="cursor-pointer text-[15px] font-medium">See the 52 required credits</summary>
          <ul className="mt-3 pb-1 grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[15px] text-ink-soft">
            <li>Language Arts 10, 11 and 12 (12)</li>
            <li>Social Studies 10, plus 11 or 12 (8)</li>
            <li>Mathematics 10, plus 11 or 12 (8)</li>
            <li>Science 10, plus 11 or 12 (8)</li>
            <li>Physical and Health Education 10 (4)</li>
            <li>Arts, or Applied Design, Skills and Technologies (4)</li>
            <li>Career-Life Education and Connections (8)</li>
            <li>Indigenous-focused course (4, can overlap)</li>
          </ul>
          <p className="mt-3 pb-1 text-[15px] leading-[1.55] text-ink-soft">
            This adds up to more than 52 because one course can meet two requirements. For example, English First Peoples 12
            counts as both Language Arts 12 and Indigenous-focused.
          </p>
        </details>
        <Link href="/credits" className="mt-6 inline-flex items-center h-11 rounded-[8px] bg-ink px-5 text-[15px] font-medium text-paper hover:opacity-85 transition-opacity">
          Track my credits
        </Link>
      </Section>

      <Section title="External credentials" id="external">
        <p className="max-w-[70ch] text-[16px] leading-[1.6]">
          These are courses, programs or activities outside the normal school curriculum that the Ministry has approved for graduation credit.
          Examples of approved organizations include the BC Conservatory of Music, 4-H British Columbia, the Duke of Edinburgh&rsquo;s Award and the Canadian Red Cross.
        </p>
        <h3 className="mt-7 font-display text-[20px] font-semibold">How to get the credit</h3>
        <ol className="mt-4 grid sm:grid-cols-2 gap-x-10 gap-y-6 max-w-[960px]">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span aria-hidden="true" className="font-display text-[28px] leading-none font-semibold text-accent">{i + 1}</span>
              <div>
                <p className="text-[16px] font-semibold">{s.title}</p>
                <p className="mt-1 text-[15px] leading-[1.55] text-ink-soft">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <h3 className="mt-8 font-display text-[20px] font-semibold">Good to know</h3>
        <ul className="mt-3 max-w-[70ch] list-disc pl-5 flex flex-col gap-2 text-[16px] leading-[1.6] marker:text-ink-faint">
          <li>School boards cannot charge you for reviewing an external credential.</li>
          <li>There is no limit on how many of these credits you can earn, but you cannot be credited twice for equivalent credentials.</li>
          <li>Grade 12 level credentials count toward your 16 Grade 12 credits.</li>
          <li>Sport credentials are electives only. They do not replace Physical and Health Education 10.</li>
          <li><strong>Colleges and universities may not accept them for admission.</strong> Check with the school you plan to attend.</li>
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-[15px]">
          <Link href="/?category=External+Credential" className="inline-flex items-center h-11 rounded-[8px] bg-ink px-5 font-medium text-paper hover:opacity-85 transition-opacity">
            Browse external credentials
          </Link>
          <SourceLink href={LINKS.directory}>Ministry directory of organizations</SourceLink>
          <SourceLink href={LINKS.sport}>Sport credentials</SourceLink>
        </div>
      </Section>

      <Section title="Which courses count?">
        <p className="max-w-[70ch] text-[16px] leading-[1.6]">Courses come in four types. Locally Developed courses are not listed on this site. External Credential also covers AP, IB and dual credit courses here.</p>
        <dl className="mt-4 max-w-[960px] border-t border-line">
          {COURSE_TYPES.map((c) => (
            <div key={c.name} className="grid sm:grid-cols-[220px_1fr_1fr] gap-x-6 gap-y-1 border-b border-line py-4 text-[15px] leading-[1.5]">
              <dt className="font-semibold">{c.name}</dt>
              <dd className="text-ink-soft">{c.what}</dd>
              <dd><span className="text-ink-soft">Counts? </span>{c.counts}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Other ways to earn credit">
        <dl className="grid sm:grid-cols-2 gap-x-10 gap-y-6 max-w-[960px]">
          {OTHER_WAYS.map((w) => (
            <div key={w.name}>
              <dt className="text-[16px] font-semibold">{w.name}</dt>
              <dd className="mt-1 text-[15px] leading-[1.55] text-ink-soft">{w.body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Sources">
        <p className="max-w-[70ch] text-[15px] leading-[1.6] text-ink-soft">
          Checked against these BC government pages on {SOURCES_CHECKED}. Rules can change, and different rules apply to adult,
          international, French Immersion and Francophone students. Always confirm your plan with your school counsellor.
        </p>
        <ul className="mt-4 flex flex-col gap-1 text-[15px]">
          <li><SourceLink href={LINKS.requirements}>Graduation requirements</SourceLink></li>
          <li><SourceLink href={EXTERNAL}>External credentials</SourceLink></li>
          <li><SourceLink href={LINKS.otherLearning}>Earning credits for other learning (policy)</SourceLink></li>
          <li><SourceLink href={LINKS.baa}>Board Authority Authorized courses</SourceLink></li>
          <li><SourceLink href={LINKS.indigenous}>Indigenous-focused requirement</SourceLink></li>
          <li><SourceLink href={LINKS.ap}>Advanced Placement</SourceLink></li>
          <li><SourceLink href={LINKS.dualCredit}>Dual credit</SourceLink></li>
        </ul>
      </Section>
    </article>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-12 sm:mt-14 scroll-mt-20">
      <h2 className="mb-4 font-display text-[26px] sm:text-[30px] font-semibold tracking-[-0.02em] leading-tight">{title}</h2>
      {children}
    </section>
  );
}

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link-ink inline-block py-1 text-ink">
      {children}
    </a>
  );
}
