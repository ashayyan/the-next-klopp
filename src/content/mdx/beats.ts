// The pure scroll-to-time map of a case-study step (08.1-14, ADR 0039): progress 0-1 over the
// step's Beat list maps linearly onto the piecewise-linear path through the beat times, exactly
// reversible (the same progress gives the same time whichever direction it arrives from). Under
// reduced motion the time snaps to the beat in view — scroll never eases or animates (ADR 0009:
// state = f(t), scroll only seeks). Pure, no React and no motion import: this module is in every
// lesson route through components.tsx, so it carries no dependency weight (08.1-01, R1).

/**
 * The index of the beat in view at `progress` 0-1 over `count` beats: the nearest beat on the
 * even spacing of the scroll span, always in range. A single beat is always index 0.
 */
export function beatIndexAt(progress: number, count: number): number {
  if (count <= 1) return 0;
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(count - 1, Math.max(0, Math.round(p * (count - 1))));
}

/**
 * The scene time of `progress` 0-1 over the beat `times` (one per Beat). The beats sit evenly
 * across the scroll span — beat i at progress i/(count-1) — and the time interpolates linearly
 * between two neighbouring beats: with times [0, 1, 2, 3] the time is 0 at progress 0, 3 at
 * progress 1 and 1.5 at progress 0.5. With `reduce` the time snaps to the time of the beat in
 * view. A single beat always gives its own time; an empty list gives 0.
 */
export function beatTimeAt(progress: number, times: readonly number[], reduce = false): number {
  const count = times.length;
  if (count === 0) return 0;
  const first = times[0] ?? 0;
  if (count === 1) return first;
  const p = Math.min(1, Math.max(0, progress));
  const index = beatIndexAt(p, count);
  if (reduce) return times[index] ?? first;
  const scaled = p * (count - 1);
  const low = Math.min(count - 1, Math.floor(scaled));
  const high = Math.min(count - 1, low + 1);
  const within = Math.min(1, Math.max(0, scaled - low));
  const lowT = times[low] ?? first;
  const highT = times[high] ?? lowT;
  return lowT + (highT - lowT) * within;
}
