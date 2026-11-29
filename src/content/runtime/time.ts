// The lesson's time estimate (LRN-01, D-11): a pure function of the lesson length, the number of
// screens and the current screen. It changes only when the screen does; nothing here reads a clock,
// so nothing can tick (LRN-04 prohibition: no countdown, no seconds).

/**
 * Whole minutes left, counting the current screen: ceil(durationMin x remaining / total), at least 1.
 * `index` is 0-based, so the first screen has all `total` screens remaining.
 */
export function timeLeftMin(durationMin: number, total: number, index: number): number {
  if (total <= 0) return Math.max(1, Math.ceil(durationMin));
  const remaining = Math.min(total, Math.max(1, total - index));
  return Math.max(1, Math.ceil((durationMin * remaining) / total));
}

/** "About {n} min left". */
export function timeLeftLabel(durationMin: number, total: number, index: number): string {
  return `About ${timeLeftMin(durationMin, total, index)} min left`;
}
