// Shared helpers for the secret-gated write endpoints (ADR-007).

import { timingSafeEqual } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

const BATCH_SIZE = 200; // upsert batch size for writes

/** Constant-time secret comparison to avoid a timing side-channel on API_WRITE_SECRET. */
export function secretMatches(provided: string | null, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Upsert rows in batches; returns the affected-row count, or throws on DB error. */
export async function upsertBatches(
  supabase: SupabaseClient,
  table: string,
  rows: object[],
  onConflict: string
): Promise<number> {
  let count = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const { error, count: affected } = await supabase
      .from(table)
      .upsert(batch, { onConflict, count: "exact" });
    if (error) throw error;
    count += affected ?? batch.length;
  }
  return count;
}
