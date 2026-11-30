// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ConceptState } from "./classify.ts";
import { quickCheckOffer } from "./quickCheck.ts";
import { conceptStates, emptyPlacement, withOverride } from "./state.ts";

const LESSON = {
  concepts: ["a", "b"],
  steps: [
    { id: "s1", stage: "hook" },
    { id: "q1", stage: "lock-in" },
    { id: "q2", stage: "lock-in" },
    { id: "c1", stage: "connect" },
  ],
};
const all = (state: ConceptState) => () => state;

describe("quickCheckOffer", () => {
  it("offers the first lock-in screen when every concept is known and the lesson is not started", () => {
    expect(quickCheckOffer(LESSON, all("known"), false)).toBe("q1");
  });

  it("offers nothing when one concept is shaky, new or not checked", () => {
    for (const state of ["shaky", "new", "not-checked"] as const) {
      const stateOf = (c: string): ConceptState => (c === "b" ? state : "known");
      expect(quickCheckOffer(LESSON, stateOf, false)).toBeNull();
    }
  });

  it("offers nothing once the lesson was started", () => {
    expect(quickCheckOffer(LESSON, all("known"), true)).toBeNull();
  });

  it("offers nothing without a lock-in screen or without concepts", () => {
    const none = { ...LESSON, steps: LESSON.steps.filter((s) => s.stage !== "lock-in") };
    expect(quickCheckOffer(none, all("known"), false)).toBeNull();
    expect(quickCheckOffer({ ...LESSON, concepts: [] }, all("known"), false)).toBeNull();
  });

  it("counts an override to known as known", () => {
    const items = [
      { id: "i1", concept: "a" },
      { id: "i2", concept: "b" },
    ];
    let value = withOverride(emptyPlacement(), "a", "known");
    value = withOverride(value, "b", "known");
    const views = conceptStates(value, items);
    expect(quickCheckOffer(LESSON, (c) => views[c]?.state ?? "new", false)).toBe("q1");
    const taught = withOverride(value, "b", "new");
    const views2 = conceptStates(taught, items);
    expect(quickCheckOffer(LESSON, (c) => views2[c]?.state ?? "new", false)).toBeNull();
  });

  it("never offers for a concept the placement map does not name", () => {
    expect(quickCheckOffer(LESSON, (c) => (c === "a" ? "known" : "new"), false)).toBeNull();
  });
});
