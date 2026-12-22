# ADR-011: Store My Credits in the Browser

**Status**: Accepted
**Date**: 2026-12-22

## Context

Students and parents need to track finished and planned courses against the 2023 graduation requirements. The site is open without an account, and most of its users are minors. A course list with completion status is personal information about a student.

## Decision

Keep the list in the browser's `localStorage`, read and written only through `src/lib/use-plan.ts`. The rules live in `src/lib/plan.ts` as pure functions. Each entry is a snapshot of the course, so the page does not download the full course list.

## Consequences

**Positive:**
- Works without logging in.
- No student records on our servers, no schema change, no new API.

**Negative:**
- The list does not follow the student to another device, and clearing browser data removes it. The page says so.
- Anyone using the same browser can see it.
- A snapshot does not change if the course is later updated in the database.

**When to revisit:**
- When students ask for their list on more than one device. Sync should then be opt-in for signed-in accounts.
