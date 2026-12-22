// The 2023 Graduation Program requirements, as tagged on each course in `gradRequirement`.
//
// `gradRequirement` is a comma-joined list, but some names contain commas themselves
// ("Indigenous-focused 10, 11 or 12"), so match by name instead of splitting.
//
// Source: BC "Graduation Requirements" policy. The first 13 add up to 52 credits. Indigenous-focused
// overlaps: those 4 credits can come from a course that also fills another requirement or an elective.

export interface Requirement {
  id: string;
  label: string;
  /** Exact name used in the course data. */
  tag: string;
  credits: number;
  overlaps?: boolean;
}

export const REQUIREMENTS: Requirement[] = [
  { id: "language-arts-10", label: "Language Arts 10", tag: "Language Arts 10", credits: 4 },
  { id: "language-arts-11", label: "Language Arts 11", tag: "Language Arts 11", credits: 4 },
  { id: "language-arts-12", label: "Language Arts 12", tag: "Language Arts 12", credits: 4 },
  { id: "math-10", label: "Mathematics 10", tag: "Mathematics 10", credits: 4 },
  { id: "math-11-12", label: "Mathematics 11 or 12", tag: "Mathematics 11 or 12", credits: 4 },
  { id: "science-10", label: "Science 10", tag: "Science 10", credits: 4 },
  { id: "science-11-12", label: "Science 11 or 12", tag: "Science 11 or 12", credits: 4 },
  { id: "social-studies-10", label: "Social Studies 10", tag: "Social Studies 10", credits: 4 },
  { id: "social-studies-11-12", label: "Social Studies 11 or 12", tag: "Social Studies 11 or 12", credits: 4 },
  { id: "phe-10", label: "Physical and Health Education 10", tag: "Physical and Health Education 10", credits: 4 },
  { id: "arts-adst", label: "Arts, or Applied Design, Skills and Technologies", tag: "Arts Educ/Applied Design, Skills, and Technologies", credits: 4 },
  { id: "career-life-education", label: "Career-Life Education", tag: "Career Life Education", credits: 4 },
  { id: "career-life-connections", label: "Career-Life Connections", tag: "Career Life Connections", credits: 4 },
  { id: "indigenous-focused", label: "Indigenous-focused", tag: "Indigenous-focused 10, 11 or 12", credits: 4, overlaps: true },
];

export function requirementsFor(gradRequirement: string | null | undefined): Requirement[] {
  return gradRequirement ? REQUIREMENTS.filter((r) => gradRequirement.includes(r.tag)) : [];
}

export function requirementLabel(id: string): string {
  return REQUIREMENTS.find((r) => r.id === id)?.label ?? id;
}

/** Reader-facing version of `gradRequirement`, e.g. "Language Arts 12 and Indigenous-focused". */
export function describeRequirement(gradRequirement: string | null): string | null {
  const labels = requirementsFor(gradRequirement).map((r) => r.label);
  return labels.length > 0 ? labels.join(" and ") : gradRequirement;
}
