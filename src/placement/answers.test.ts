import { describe, expect, it } from "vitest";
import type { PlacementValue } from "../progress/schema.ts";
import { answerLines } from "./answers.ts";

const AT = "2026-11-28T09:00:00.000Z";
const ITEMS = [
  {
    id: "q1",
    concept: "pitch-dimensions",
    options: [
      { id: "a", label: "100 m by 64 m" },
      { id: "b", label: "105 m by 68 m" },
    ],
  },
  { id: "q2", concept: "pitch-dimensions", options: [{ id: "a", label: "90 m and 120 m" }] },
  { id: "q3", concept: "offside-position" },
  { id: "q4", concept: "pitch-dimensions", options: [{ id: "a", label: "x" }] },
];

function value(latest: PlacementValue["latest"]): PlacementValue {
  return { version: 1, parts: {}, latest, overrides: {} };
}

describe("answerLines", () => {
  it("says what was chosen and how sure, one line per answered item, never right or wrong", () => {
    const lines = answerLines(
      "pitch-dimensions",
      value({
        q1: { cell: "S", choiceId: "b", answeredAt: AT, attemptNo: 1 },
        q2: { cell: "W", choiceId: "a", answeredAt: AT, attemptNo: 1 },
        q4: { cell: "N", answeredAt: AT, attemptNo: 1 },
      }),
      ITEMS,
    );
    expect(lines).toEqual([
      "You chose “105 m by 68 m” (I’m sure).",
      "You chose “90 m and 120 m” (Half guessing).",
      "You chose “Not sure yet”.",
    ]);
  });

  it("a sure mistake still says I'm sure; a pitch item names the pitch", () => {
    expect(
      answerLines(
        "offside-position",
        value({ q3: { cell: "M", answeredAt: AT, attemptNo: 1 } }),
        ITEMS,
      ),
    ).toEqual(["You marked a spot on the pitch (I’m sure)."]);
    expect(
      answerLines(
        "pitch-dimensions",
        value({ q1: { cell: "M", choiceId: "a", answeredAt: AT, attemptNo: 1 } }),
        ITEMS,
      ),
    ).toEqual(["You chose “100 m by 64 m” (I’m sure)."]);
  });

  it("skips an unanswered item, an unknown option and an unknown item id", () => {
    expect(answerLines("pitch-dimensions", value({}), ITEMS)).toEqual([]);
    expect(
      answerLines(
        "pitch-dimensions",
        value({
          q1: { cell: "S", choiceId: "zzz", answeredAt: AT, attemptNo: 1 },
          "not-in-build": { cell: "S", choiceId: "a", answeredAt: AT, attemptNo: 1 },
        }),
        ITEMS,
      ),
    ).toEqual([]);
  });
});
