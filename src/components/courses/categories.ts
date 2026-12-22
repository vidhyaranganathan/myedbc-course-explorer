export const CATEGORY_GLOSSARY = [
  { name: "Ministry", tone: "tone-blue", description: "Courses developed by the BC Ministry of Education" },
  { name: "Board Authority Authorized", tone: "tone-green", description: "Courses approved by local school boards" },
  { name: "Locally Developed", tone: "tone-amber", description: "Courses developed by individual schools" },
  { name: "External Credential", tone: "tone-red", description: "Approved external courses students can take to earn course credits" },
];

export function categoryTone(category: string): string {
  return CATEGORY_GLOSSARY.find((c) => c.name === category)?.tone ?? "tone-blue";
}
