// One-to-one matching of the learner's discs to the target spots of `arrange-shape` (06-RESEARCH
// Pattern 7, D-18). Pure canonical-metre maths with no React and no DOM, so the component, the text
// version, the content validator and the walker oracle all import the same code.
//
// Two questions, two functions, never swapped:
//   feasibleWithin   decides CORRECTNESS: does a perfect matching exist whose every pair is within
//                    the tolerance? The minimum-total-distance assignment must not decide this, it
//                    can pair one disc badly to save metres elsewhere and mark a valid shape wrong.
//   minSumAssignment decides what is DRAWN: which disc is joined to which spot by a gap line.
import type { Pt } from "../../pitch/view.ts";

/** The most players an item holds (the item schema's maximum); 2^11 states keep the DP instant. */
export const MAX_PLAYERS = 11;

function distance(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * True when every disc can be given its own spot within `tolerance` metres. Augmenting-path
 * (Kuhn's) bipartite matching on the "within tolerance" graph. Needs as many spots as discs.
 */
export function feasibleWithin(
  positions: readonly Pt[],
  targets: readonly Pt[],
  tolerance: number,
): boolean {
  if (positions.length !== targets.length) return false;
  const reachable = positions.map((p) => targets.map((t) => distance(p, t) <= tolerance));
  const owner: number[] = targets.map(() => -1);
  const augment = (disc: number, seen: boolean[]): boolean => {
    for (let spot = 0; spot < targets.length; spot += 1) {
      if (!reachable[disc]?.[spot] || seen[spot]) continue;
      seen[spot] = true;
      const holder = owner[spot] ?? -1;
      if (holder === -1 || augment(holder, seen)) {
        owner[spot] = disc;
        return true;
      }
    }
    return false;
  };
  for (let disc = 0; disc < positions.length; disc += 1) {
    if (
      !augment(
        disc,
        targets.map(() => false),
      )
    )
      return false;
  }
  return true;
}

/** Totals within this many metres count as a tie, so float noise never decides a pairing. */
const TIE_M = 1e-9;

interface Cost {
  sum: number;
  max: number;
}

function better(a: Cost, b: Cost): boolean {
  if (Math.abs(a.sum - b.sum) > TIE_M) return a.sum < b.sum;
  return a.max < b.max - TIE_M;
}

/**
 * The assignment with the smallest total distance: `result[i]` is the index of the spot given to
 * disc i. Ties are broken by the smaller largest gap (so the worst miss is as small as it can be at
 * that total). Bitmask DP over the spots, exact for the 3 to 11 players an item holds.
 *
 * `within` forbids pairs farther apart than that many metres. It is used only to draw a shape that
 * IS correct: the display then pairs every disc inside the tolerance, so "Correct" never sits above
 * a gap line. When no such assignment exists the unrestricted one is returned.
 */
export function minSumAssignment(
  positions: readonly Pt[],
  targets: readonly Pt[],
  within?: number,
): number[] {
  const n = positions.length;
  if (n !== targets.length)
    throw new Error("minSumAssignment: positions and targets differ in length");
  if (n > MAX_PLAYERS) throw new Error(`minSumAssignment: at most ${MAX_PLAYERS} players`);
  const cost = positions.map((p) => targets.map((t) => distance(p, t)));
  const run = (limit: number): number[] | null => {
    const full = (1 << n) - 1;
    // best[mask]: the cheapest way to give discs 0..popcount(mask)-1 the spots in mask.
    const best: (Cost | null)[] = new Array<Cost | null>(full + 1).fill(null);
    const from: number[] = new Array<number>(full + 1).fill(-1);
    best[0] = { sum: 0, max: 0 };
    for (let mask = 0; mask < full; mask += 1) {
      const here = best[mask];
      if (!here) continue;
      let disc = 0;
      for (let bits = mask; bits > 0; bits &= bits - 1) disc += 1;
      for (let spot = 0; spot < n; spot += 1) {
        if (mask & (1 << spot)) continue;
        const d = cost[disc]?.[spot] ?? Number.POSITIVE_INFINITY;
        if (d > limit) continue;
        const next = mask | (1 << spot);
        const candidate = { sum: here.sum + d, max: Math.max(here.max, d) };
        const current = best[next];
        if (!current || better(candidate, current)) {
          best[next] = candidate;
          from[next] = spot;
        }
      }
    }
    if (!best[full]) return null;
    const out: number[] = new Array<number>(n).fill(0);
    let mask = full;
    for (let disc = n - 1; disc >= 0; disc -= 1) {
      const spot = from[mask] ?? 0;
      out[disc] = spot;
      mask &= ~(1 << spot);
    }
    return out;
  };
  const limited = within === undefined ? null : run(within);
  return limited ?? (run(Number.POSITIVE_INFINITY) as number[]);
}
