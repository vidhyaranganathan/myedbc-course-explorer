// What each category means for graduation. Wording follows the BC graduation policy pages
// linked from src/app/guide/page.tsx. Re-check those before changing any claim here.
export const CATEGORY_GLOSSARY = [
  {
    name: "Ministry",
    tone: "tone-blue",
    description: "Courses developed by the BC Ministry of Education",
    counts: "Can count as required courses or electives.",
  },
  {
    name: "Board Authority Authorized",
    tone: "tone-green",
    description: "Courses approved by local school boards",
    counts: "Count as electives. Only offered where a board has approved them.",
  },
  {
    name: "Locally Developed",
    tone: "tone-amber",
    description: "Courses developed by individual schools",
    counts: "Do not count toward the 28 elective credits needed to graduate.",
  },
  {
    name: "External Credential",
    tone: "tone-red",
    description: "Approved learning done outside school, such as music exams or sport certification",
    counts: "Your school adds the credit once you show proof that you completed it.",
  },
];

export function categoryInfo(category: string) {
  return CATEGORY_GLOSSARY.find((c) => c.name === category);
}

export function categoryTone(category: string): string {
  return categoryInfo(category)?.tone ?? "tone-blue";
}
