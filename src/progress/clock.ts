// The only time source of progress code (D-07). Every module under src/progress reads the time
// through `now()`, never `new Date()` or `Date.now()`, so a test or the fixtures build can fix it.
// Only the fixtures-build hook (plan 06-03) calls `setNowForWalker`; study builds never do.

let fixed: Date | null = null;

/** The current instant, or the fixed one a walker run set. */
export function now(): Date {
  return fixed ? new Date(fixed.getTime()) : new Date();
}

/** Fix the clock at an instant, or pass `null` to release it. */
export function setNowForWalker(at: Date | null): void {
  fixed = at ? new Date(at.getTime()) : null;
}
