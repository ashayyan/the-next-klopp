// The pitch-size thresholds are the Law 1 and Premier League Rule K.17 values of the source registry
// (src-ifab-laws-2026-27 law1-*, src-pl-handbook-2026-27 rule-k17-pitch-size), pinned here so a
// rounded or eased threshold fails a test (07-RESEARCH Pitfall 3, Inkworks rule 3).
import { describe, expect, it } from "vitest";
import {
  clampSize,
  INTERNATIONAL,
  internationalLine,
  k17Line,
  LAW1,
  law1Line,
  PREMIER_LEAGUE,
  readout,
  sizeLabel,
} from "./model.ts";

describe("pitch-size constants", () => {
  it("equal the registry figures", () => {
    expect([...LAW1.length, ...LAW1.width]).toEqual([90, 120, 45, 90]);
    expect([...INTERNATIONAL.length, ...INTERNATIONAL.width]).toEqual([100, 110, 64, 75]);
    expect([PREMIER_LEAGUE.length, PREMIER_LEAGUE.width]).toEqual([105, 68]);
  });
});

describe("readout", () => {
  it("105 by 68: Law 1 allowed, international allowed, K.17 matches", () => {
    const r = readout({ length: 105, width: 68 });
    expect(r.law1.allowed).toBe(true);
    expect(r.international.allowed).toBe(true);
    expect(r.k17).toEqual({ matches: true, lengthDiff: 0, widthDiff: 0 });
    expect(k17Line({ length: 105, width: 68 })).toBe(
      "Premier League Rule K.17: matches 105 m by 68 m.",
    );
  });

  it("100 by 64: international allowed, 5 m shorter and 4 m narrower than K.17", () => {
    const size = { length: 100, width: 64 };
    expect(readout(size).international.allowed).toBe(true);
    expect(readout(size).k17).toEqual({ matches: false, lengthDiff: -5, widthDiff: -4 });
    expect(k17Line(size)).toBe(
      "Premier League Rule K.17: 5 m shorter and 4 m narrower than 105 m by 68 m.",
    );
  });

  it("120 by 89: Law 1 allowed, international not allowed", () => {
    const size = { length: 120, width: 89 };
    expect(readout(size).law1.allowed).toBe(true);
    expect(readout(size).international.allowed).toBe(false);
    expect(internationalLine(size)).toBe(
      "International matches: not allowed. They need 100–110 m by 64–75 m.",
    );
  });

  it("switches exactly at each international threshold, inclusive", () => {
    const at = (length: number, width: number) => readout({ length, width }).international.allowed;
    expect(at(99, 64)).toBe(false);
    expect(at(100, 64)).toBe(true);
    expect(at(110, 75)).toBe(true);
    expect(at(111, 75)).toBe(false);
    expect(at(105, 63)).toBe(false);
    expect(at(105, 64)).toBe(true);
    expect(at(105, 75)).toBe(true);
    expect(at(105, 76)).toBe(false);
  });

  it("switches exactly at 105 and 68 for the K.17 line, and leaves a zero part out", () => {
    expect(readout({ length: 104, width: 68 }).k17.matches).toBe(false);
    expect(readout({ length: 106, width: 68 }).k17.matches).toBe(false);
    expect(readout({ length: 105, width: 67 }).k17.matches).toBe(false);
    expect(readout({ length: 105, width: 69 }).k17.matches).toBe(false);
    expect(k17Line({ length: 110, width: 68 })).toBe(
      "Premier League Rule K.17: 5 m longer than 105 m by 68 m.",
    );
    expect(k17Line({ length: 105, width: 75 })).toBe(
      "Premier League Rule K.17: 7 m wider than 105 m by 68 m.",
    );
  });

  it("says a size outside Law 1 is not allowed", () => {
    expect(readout({ length: 89, width: 60 }).law1.allowed).toBe(false);
    expect(readout({ length: 121, width: 60 }).law1.allowed).toBe(false);
    expect(readout({ length: 100, width: 44 }).law1.allowed).toBe(false);
    expect(readout({ length: 100, width: 91 }).law1.allowed).toBe(false);
    expect(readout({ length: 90, width: 90 }).law1.allowed).toBe(false);
    expect(law1Line({ length: 90, width: 90 })).toBe("Law 1: not allowed.");
  });

  it("adds the limit sentence on a Law 1 edge only", () => {
    expect(law1Line({ length: 105, width: 68 })).toBe("Law 1: allowed.");
    expect(law1Line({ length: 120, width: 70 })).toContain("touchlines are 90–120 m");
    expect(law1Line({ length: 100, width: 45 })).toContain("goal lines are 45–90 m");
    expect(law1Line({ length: 91, width: 90 })).toContain("Touchlines must be longer");
  });

  it("writes the heading as length by width", () => {
    expect(sizeLabel({ length: 105, width: 68 })).toBe("105 m by 68 m");
  });
});

describe("clampSize", () => {
  it("keeps the legal edge 91 by 90", () => {
    expect(clampSize({ length: 91, width: 90 })).toEqual({ length: 91, width: 90 });
  });

  it("pulls 90 by 90 down to 90 by 89 (touchline longer than goal line)", () => {
    expect(clampSize({ length: 90, width: 90 })).toEqual({ length: 90, width: 89 });
  });

  it("clamps 130 by 30 to 120 by 45", () => {
    expect(clampSize({ length: 130, width: 30 })).toEqual({ length: 120, width: 45 });
  });

  it("rounds to whole metres and respects a larger snap", () => {
    expect(clampSize({ length: 104.6, width: 67.4 })).toEqual({ length: 105, width: 67 });
    expect(clampSize({ length: 104, width: 67 }, 5)).toEqual({ length: 105, width: 65 });
  });
});
