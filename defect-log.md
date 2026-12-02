
# Practice Work 08 — Defect Log

## BUG-A: Touching endpoints treated as overlap

- File: src/App.tsx
- Function: overlaps()
- Test: BUG-A — allows touching endpoints
- Input:
  - Candidate: 11:00–12:00 (660–720)
  - Existing booking: 10:00–11:00 (600–660)
- Expected: false
- Actual: true
- Root cause: The overlap condition uses <= instead of <.
- Impact: Valid bookings are incorrectly rejected.
- Status: Reproduced, not yet fixed.

## Test evidence

Command: npx vitest run

Results:
- 4 tests total
- 2 passed
- 2 failed

The second failed test is affected by BUG-A and
does not independently confirm data mutation.
