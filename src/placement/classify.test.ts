// @vitest-environment node
// The one classification rule (D-20): every cell, every concept result for 0, 1 and 2 items, and
// every pair of cells (the boundary edge). No score appears anywhere in this table.
import { describe, expect, it } from "vitest";
import { type Cell, cellOf, classifyConcept, misconception } from "./classify.ts";

const CELLS: readonly Cell[] = ["S", "G", "M", "W", "N"];

describe("cellOf", () => {
  it("Not sure yet is N whatever else is true", () => {
    expect(cellOf({ notSureYet: true, correct: true, confidence: "sure" })).toBe("N");
    expect(cellOf({ notSureYet: true, correct: false, confidence: null })).toBe("N");
  });

  it("right and sure is S, right and half guessing is G", () => {
    expect(cellOf({ notSureYet: false, correct: true, confidence: "sure" })).toBe("S");
    expect(cellOf({ notSureYet: false, correct: true, confidence: "guess" })).toBe("G");
  });

  it("wrong and sure is M, wrong and half guessing is W", () => {
    expect(cellOf({ notSureYet: false, correct: false, confidence: "sure" })).toBe("M");
    expect(cellOf({ notSureYet: false, correct: false, confidence: "guess" })).toBe("W");
  });
});

describe("classifyConcept", () => {
  it("no answer is not-checked", () => {
    expect(classifyConcept([])).toBe("not-checked");
  });

  it("one item: only S is known, only W or N is new, the rest are shaky", () => {
    expect(classifyConcept(["S"])).toBe("known");
    expect(classifyConcept(["W"])).toBe("new");
    expect(classifyConcept(["N"])).toBe("new");
    expect(classifyConcept(["G"])).toBe("shaky");
    expect(classifyConcept(["M"])).toBe("shaky");
  });

  it("the named two-item cases", () => {
    const table: [Cell[], string][] = [
      [["S", "S"], "known"],
      [["S", "G"], "shaky"],
      [["G", "G"], "shaky"],
      [["S", "M"], "shaky"],
      [["M", "M"], "shaky"],
      [["W", "N"], "new"],
      [["N", "N"], "new"],
      [["S", "W"], "shaky"],
      [["G", "N"], "shaky"],
    ];
    for (const [cells, state] of table) expect(classifyConcept(cells), cells.join("")).toBe(state);
  });

  it("every pair of cells follows the rule: known only for S,S; new only for W or N pairs", () => {
    for (const a of CELLS) {
      for (const b of CELLS) {
        const want =
          a === "S" && b === "S"
            ? "known"
            : (a === "W" || a === "N") && (b === "W" || b === "N")
              ? "new"
              : "shaky";
        expect(classifyConcept([a, b]), `${a}${b}`).toBe(want);
      }
    }
  });

  it("the order of the cells does not matter", () => {
    for (const a of CELLS)
      for (const b of CELLS) {
        expect(classifyConcept([a, b])).toBe(classifyConcept([b, a]));
      }
  });
});

describe("misconception", () => {
  it("is true when any cell is a sure mistake", () => {
    expect(misconception(["S", "M"])).toBe(true);
    expect(misconception(["M"])).toBe(true);
    expect(misconception(["S", "G", "W", "N"])).toBe(false);
    expect(misconception([])).toBe(false);
  });
});
