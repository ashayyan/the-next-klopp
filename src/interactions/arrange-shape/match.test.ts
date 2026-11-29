import { describe, expect, it } from "vitest";
import type { Pt } from "../../pitch/view.ts";
import { feasibleWithin, minSumAssignment } from "./match.ts";

const pts = (...xy: [number, number][]): Pt[] => xy.map(([x, y]) => ({ x, y }));
const total = (positions: Pt[], targets: Pt[], assignment: number[]) =>
  assignment.reduce((sum, spot, i) => {
    const a = positions[i] as Pt;
    const b = targets[spot] as Pt;
    return sum + Math.hypot(a.x - b.x, a.y - b.y);
  }, 0);

/** Every permutation of 0..n-1, for the brute-force check at small n. */
function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  return permutations(n - 1).flatMap((p) =>
    Array.from({ length: n }, (_, at) => [...p.slice(0, at), n - 1, ...p.slice(at)]),
  );
}

// Two discs, two spots, tolerance 4: pairing each disc with its own spot keeps both within 3.6 m,
// but the minimum-total pairing (6.47 m against 7.21 m) sends one disc 4.47 m, over the tolerance.
const POSITIONS = pts([8, 4], [3, 6]);
const TARGETS = pts([5, 2], [6, 4]);

describe("feasibleWithin", () => {
  it("is true when a valid pairing exists that the minimum-sum assignment would not pick", () => {
    expect(minSumAssignment(POSITIONS, TARGETS)).toEqual([1, 0]);
    expect(total(POSITIONS, TARGETS, [1, 0])).toBeLessThan(total(POSITIONS, TARGETS, [0, 1]));
    // ...yet the shape is valid: disc 1 to spot 1 and disc 2 to spot 2 are both within 4 m.
    expect(feasibleWithin(POSITIONS, TARGETS, 4)).toBe(true);
  });

  it("is false when two discs sit on one spot and the other spot is empty beyond the tolerance", () => {
    expect(feasibleWithin(pts([10, 10], [10, 10]), pts([10, 10], [40, 40]), 4)).toBe(false);
  });

  it("is false when the counts differ and true for an exact shape in any order", () => {
    expect(feasibleWithin(pts([0, 0]), pts([0, 0], [1, 1]), 4)).toBe(false);
    const line = pts([30, 10], [30, 26], [30, 42], [30, 58]);
    expect(feasibleWithin(line, [...line].reverse(), 0.1)).toBe(true);
  });

  it("counts a pair exactly at the tolerance as within", () => {
    expect(feasibleWithin(pts([0, 0]), pts([3, 4]), 5)).toBe(true);
    expect(feasibleWithin(pts([0, 0]), pts([3, 4]), 4.99)).toBe(false);
  });

  it("finds a matching that needs an augmenting path", () => {
    // Disc 0 reaches spots 0 and 1, disc 1 only spot 0: disc 0 must give way to spot 1.
    expect(feasibleWithin(pts([0, 0], [0, 4]), pts([0, 2], [0, -2]), 2.01)).toBe(true);
  });
});

describe("minSumAssignment", () => {
  it("returns the optimal total for n = 3 and n = 4 (checked against every permutation)", () => {
    const cases: [Pt[], Pt[]][] = [
      [pts([1, 1], [9, 2], [4, 8]), pts([8, 1], [2, 2], [5, 9])],
      [pts([2, 3], [30, 5], [14, 40], [60, 60]), pts([55, 58], [3, 5], [16, 42], [28, 9])],
    ];
    for (const [positions, targets] of cases) {
      const best = Math.min(
        ...permutations(positions.length).map((p) => total(positions, targets, p)),
      );
      expect(total(positions, targets, minSumAssignment(positions, targets))).toBeCloseTo(best, 9);
    }
  });

  it("is optimal for n = 11 and runs under 200 ms", () => {
    // On one line the optimum is the sorted pairing, so the DP is checked without brute force.
    const xs = [9, 70, 33, 51, 12, 88, 24, 45, 3, 60, 97];
    const ts = [50, 5, 80, 20, 66, 41, 95, 14, 28, 72, 36];
    const positions = xs.map((x) => ({ x, y: 10 }));
    const targets = ts.map((x) => ({ x, y: 10 }));
    const started = performance.now();
    const assignment = minSumAssignment(positions, targets);
    expect(performance.now() - started).toBeLessThan(200);
    expect([...assignment].sort((a, b) => a - b)).toEqual(ts.map((_, i) => i));
    const sortedX = [...xs].sort((a, b) => a - b);
    const sortedT = [...ts].sort((a, b) => a - b);
    const optimum = sortedX.reduce((sum, x, i) => sum + Math.abs(x - (sortedT[i] ?? 0)), 0);
    expect(total(positions, targets, assignment)).toBeCloseTo(optimum, 9);
  });

  it("breaks a tie in the total by the smaller largest gap", () => {
    // Both pairings total 11 m, but one has a 9 m gap and the other a 10 m gap.
    const positions = pts([0, 0], [1, 0]);
    expect(minSumAssignment(positions, pts([2, 0], [10, 0]))).toEqual([0, 1]);
    expect(minSumAssignment(positions, pts([10, 0], [2, 0]))).toEqual([1, 0]);
  });

  it("keeps every pair within a limit when it can, and falls back when it cannot", () => {
    expect(minSumAssignment(POSITIONS, TARGETS, 4)).toEqual([0, 1]);
    expect(minSumAssignment(POSITIONS, TARGETS, 1)).toEqual([1, 0]);
  });

  it("refuses a length mismatch and more than 11 players", () => {
    expect(() => minSumAssignment(pts([0, 0]), pts([0, 0], [1, 1]))).toThrow();
    const twelve = Array.from({ length: 12 }, (_, i) => ({ x: i, y: 0 }));
    expect(() => minSumAssignment(twelve, twelve)).toThrow();
  });
});
