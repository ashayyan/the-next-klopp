// The pitch-size thresholds are the Law 1 and Premier League Rule K.17 values of the source registry
// (src-ifab-laws-2026-27 law1-*, src-pl-handbook-2026-27 rule-k17-pitch-size), pinned here so a
// rounded or eased threshold fails a test (07-RESEARCH Pitfall 3, Inkworks rule 3).
import { describe, expect, it } from "vitest";
import {
  announcement,
  clampSize,
  constrainCorner,
  FRAME,
  handleName,
  INTERNATIONAL,
  INTERNATIONAL_RECT,
  internationalLine,
  isSizeStillShow,
  k17Line,
  LAW1,
  LAW1_POLYGON,
  law1Line,
  limitSentence,
  nextSize,
  PREMIER_LEAGUE,
  readout,
  SIZE_STILL_SHOWS,
  STILL_PRESETS,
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

describe("limitSentence (UI-SPEC readout copy)", () => {
  it("is null away from every limit and for a size Law 1 does not allow", () => {
    expect(limitSentence({ length: 105, width: 68 })).toBeNull();
    expect(limitSentence({ length: 89, width: 60 })).toBeNull();
    expect(limitSentence({ length: 90, width: 90 })).toBeNull();
  });

  it("names the touchline limit at 90 and 120", () => {
    const text = "This is the Law 1 limit: touchlines are 90–120 m.";
    expect(limitSentence({ length: 90, width: 60 })).toBe(text);
    expect(limitSentence({ length: 120, width: 60 })).toBe(text);
  });

  it("names the goal line limit at 45 and 90", () => {
    const text = "This is the Law 1 limit: goal lines are 45–90 m.";
    expect(limitSentence({ length: 100, width: 45 })).toBe(text);
    expect(limitSentence({ length: 100, width: 90 })).toBe(text);
  });

  it("names the adjacency edge where the goal line is one metre under the touchline", () => {
    const text = "Touchlines must be longer than goal lines.";
    expect(limitSentence({ length: 90, width: 89 })).toBe(text);
    expect(limitSentence({ length: 91, width: 90 })).toBe(text);
  });

  it("is the sentence law1Line adds, and only that", () => {
    for (const size of [
      { length: 120, width: 90 },
      { length: 90, width: 45 },
      { length: 100, width: 90 },
      { length: 105, width: 68 },
    ]) {
      const sentence = limitSentence(size);
      expect(law1Line(size)).toBe(
        sentence === null ? "Law 1: allowed." : `Law 1: allowed. ${sentence}`,
      );
    }
  });
});

describe("the Law 1 corner polygon and the international rectangle", () => {
  it("has the five Law 1 vertices in order", () => {
    expect(LAW1_POLYGON.map((p) => [p.x, p.y])).toEqual([
      [90, 45],
      [120, 45],
      [120, 90],
      [91, 90],
      [90, 89],
    ]);
  });

  it("has the four international corners", () => {
    expect(INTERNATIONAL_RECT.map((p) => [p.x, p.y])).toEqual([
      [100, 64],
      [110, 64],
      [110, 75],
      [100, 75],
    ]);
  });

  it("every vertex of both shapes is a size the readout calls allowed", () => {
    for (const p of LAW1_POLYGON)
      expect(readout({ length: p.x, width: p.y }).law1.allowed).toBe(true);
    for (const p of INTERNATIONAL_RECT) {
      expect(readout({ length: p.x, width: p.y }).international.allowed).toBe(true);
    }
  });

  it("the frame is the largest Law 1 pitch", () => {
    expect([FRAME.length, FRAME.width]).toEqual([120, 90]);
  });
});

describe("constrainCorner: a drag point outside the polygon goes to the nearest legal corner", () => {
  it("clamps each side of the rectangle part", () => {
    expect(constrainCorner({ x: 130, y: 30 })).toEqual({ x: 120, y: 45 });
    expect(constrainCorner({ x: 80, y: 70 })).toEqual({ x: 90, y: 70 });
    expect(constrainCorner({ x: 105, y: 100 })).toEqual({ x: 105, y: 90 });
    expect(constrainCorner({ x: 105, y: 10 })).toEqual({ x: 105, y: 45 });
  });

  it("pulls the cut corner onto its diagonal edge", () => {
    expect(constrainCorner({ x: 90, y: 90 })).toEqual({ x: 90, y: 89 });
    expect(constrainCorner({ x: 85, y: 95 })).toEqual({ x: 90, y: 89 });
    expect(constrainCorner({ x: 91, y: 90 })).toEqual({ x: 91, y: 90 });
  });

  it("snaps a fractional point to whole metres", () => {
    expect(constrainCorner({ x: 104.6, y: 67.4 })).toEqual({ x: 105, y: 67 });
  });
});

describe("nextSize keeps the previous value for input that is not a number (T-07-07)", () => {
  const before = { length: 100, width: 60 };
  it("ignores NaN and infinity", () => {
    expect(nextSize(before, { length: Number.NaN, width: 60 })).toEqual(before);
    expect(nextSize(before, { length: 100, width: Number.POSITIVE_INFINITY })).toEqual(before);
  });
  it("clamps a finite request", () => {
    expect(nextSize(before, { length: 500, width: 10 })).toEqual({ length: 120, width: 45 });
  });
});

describe("announcement and handle name", () => {
  it("speaks the size and the three rule lines", () => {
    expect(announcement({ length: 105, width: 68 })).toBe(
      "105 m by 68 m. Law 1: allowed. International matches: allowed. Premier League Rule K.17: matches 105 m by 68 m.",
    );
  });

  it("names the handle with the live size", () => {
    expect(handleName({ length: 90, width: 45 })).toBe(
      "Pitch corner: 90 m by 45 m. Use the arrow keys to resize.",
    );
  });
});

describe("the still presets (SizeStill)", () => {
  it("has a preset for every show value and refuses any other", () => {
    for (const show of SIZE_STILL_SHOWS) expect(STILL_PRESETS[show]).toBeDefined();
    expect(isSizeStillShow("law1")).toBe(true);
    expect(isSizeStillShow("nonsense")).toBe(false);
    expect(isSizeStillShow(undefined)).toBe(false);
  });

  it("law1 draws the smallest and largest outlines with their chips and no zone", () => {
    expect(STILL_PRESETS.law1.outlines).toEqual([
      { length: 90, width: 45, label: "Smallest: 90 m by 45 m" },
      { length: 120, width: 90, label: "Largest: 120 m by 90 m" },
    ]);
    expect(STILL_PRESETS.law1.zones).toBe(false);
  });

  it("ranges has both zones and no 105 by 68 field; answer has the diamond on the 105 by 68 field", () => {
    expect(STILL_PRESETS.ranges.zones).toBe(true);
    expect(STILL_PRESETS.ranges.field).not.toEqual({ length: 105, width: 68 });
    expect(STILL_PRESETS.answer.answer).toBe(true);
    expect(STILL_PRESETS.answer.field).toEqual({ length: 105, width: 68 });
  });

  it("every outline is a size Law 1 allows", () => {
    for (const show of SIZE_STILL_SHOWS) {
      for (const o of STILL_PRESETS[show].outlines) {
        expect(readout({ length: o.length, width: o.width }).law1.allowed).toBe(true);
      }
    }
  });
});
