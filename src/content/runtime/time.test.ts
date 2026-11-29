// @vitest-environment node
import { describe, expect, it } from "vitest";
import { timeLeftLabel, timeLeftMin } from "./time.ts";

describe("timeLeftMin", () => {
  it("counts the current screen as remaining", () => {
    expect(timeLeftMin(6, 8, 0)).toBe(6);
    expect(timeLeftMin(6, 8, 1)).toBe(6);
    expect(timeLeftMin(6, 8, 7)).toBe(1);
    expect(timeLeftMin(12, 3, 2)).toBe(4);
  });

  it("is never below 1", () => {
    expect(timeLeftMin(1, 20, 19)).toBe(1);
    expect(timeLeftMin(0, 5, 2)).toBe(1);
    // An index past the end still reads as the last screen.
    expect(timeLeftMin(6, 8, 99)).toBe(1);
  });

  it("never grows as the learner moves forward", () => {
    let last = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 9; i++) {
      const n = timeLeftMin(7, 9, i);
      expect(n).toBeLessThanOrEqual(last);
      last = n;
    }
  });

  it("is a pure function of its arguments: the same call twice gives the same answer", () => {
    expect(timeLeftMin(7, 9, 4)).toBe(timeLeftMin(7, 9, 4));
  });
});

describe("timeLeftLabel", () => {
  it("reads About {n} min left, with no seconds", () => {
    expect(timeLeftLabel(6, 8, 0)).toBe("About 6 min left");
    expect(timeLeftLabel(6, 8, 7)).toBe("About 1 min left");
    expect(timeLeftLabel(6, 8, 3)).not.toMatch(/sec|:\d\d/);
  });
});
