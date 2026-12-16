/**
 * Build the POST /api/schools payload from the research files (ADR-011).
 *
 * Reads docs/research/lower-mainland/sdNN-*.json and writes one JSON payload
 * ({ districts, schools, programs }, snake_case rows matching the DB columns).
 * Load it with `npm run db:load -- <out.json>`.
 *
 * Usage:
 *   npm run db:build-schools -- ./schools-payload.json
 */

import * as fs from "fs";
import * as path from "path";
import { researchToPayload, type ResearchFile } from "../src/lib/schools-mapper";

const RESEARCH_DIR = "docs/research/lower-mainland";

function main() {
  const outPath = process.argv[2];
  if (!outPath) {
    console.error("Usage: npm run db:build-schools -- <out.json>");
    process.exit(1);
  }
  const files = fs
    .readdirSync(RESEARCH_DIR)
    .filter((f) => /^sd\d+-.+\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(RESEARCH_DIR, f), "utf-8")) as ResearchFile);

  const payload = researchToPayload(files);
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));
  console.log(
    `Wrote ${outPath}: ${payload.districts.length} districts, ` +
      `${payload.schools.length} schools, ${payload.programs.length} programs`
  );
}

main();
