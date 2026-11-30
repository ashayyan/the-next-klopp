// @vitest-environment node
// What the stored placement row means: the next unanswered question, resume after a retake, derived
// concept states with overrides, and the pure row updates the store writes.
import { describe, expect, it } from "vitest";
import type { PlacementValue } from "../progress/schema.ts";
import {
  answeredCount,
  applyAnswer,
  conceptStates,
  currentAttempt,
  effectiveState,
  emptyPlacement,
  finishedOnce,
  finishedValue,
  nextUnanswered,
  type PartItems,
  partStatus,
  placementOverall,
} from "./state.ts";

const PART: PartItems = {
  id: "the-game",
  items: ["q1", "q2", "q3", "q4", "q5", "q6"].map((id) => ({ id })),
};
const AT = "2026-11-29T09:00:00.000Z";
const LATER = "2026-11-29T09:30:00.000Z";

function answered(n: number): PlacementValue {
  let value = emptyPlacement();
  for (let i = 0; i < n; i += 1) {
    value = applyAnswer(value, { partId: "the-game", itemId: `q${i + 1}`, cell: "S" }, AT);
  }
  return value;
}

describe("nextUnanswered", () => {
  it("no answers gives 0, three answered gives 3, all six gives null", () => {
    expect(nextUnanswered(emptyPlacement(), PART)).toBe(0);
    expect(nextUnanswered(answered(3), PART)).toBe(3);
    expect(nextUnanswered(answered(6), PART)).toBeNull();
  });

  it("after a retake (attempt 2) the answers of attempt 1 count as unanswered", () => {
    const first = answered(6);
    const closed = finishedValue(first, "the-game", LATER);
    expect(currentAttempt(closed.parts["the-game"])).toBe(2);
    expect(nextUnanswered(closed, PART)).toBe(0);
    const retake = applyAnswer(closed, { partId: "the-game", itemId: "q1", cell: "G" }, LATER);
    expect(retake.parts["the-game"]).toMatchObject({ status: "in-progress", attemptNo: 2 });
    expect(retake.latest.q1).toMatchObject({ cell: "G", attemptNo: 2 });
    expect(retake.latest.q2).toMatchObject({ attemptNo: 1 });
    expect(nextUnanswered(retake, PART)).toBe(1);
    expect(answeredCount(retake, PART)).toBe(1);
  });

  it("ignores ids it does not know", () => {
    const value = {
      ...emptyPlacement(),
      latest: { stray: { cell: "S" as const, answeredAt: AT, attemptNo: 1 } },
    };
    expect(nextUnanswered(value, PART)).toBe(0);
  });
});

describe("part status", () => {
  it("not-started, in-progress, finished, and finished at least once during a retake", () => {
    expect(partStatus(undefined)).toBe("not-started");
    const mid = answered(2);
    expect(partStatus(mid.parts["the-game"])).toBe("in-progress");
    expect(finishedOnce(mid.parts["the-game"])).toBe(false);
    const done = finishedValue(answered(6), "the-game", LATER);
    expect(partStatus(done.parts["the-game"])).toBe("finished");
    expect(finishedOnce(done.parts["the-game"])).toBe(true);
    const retake = applyAnswer(done, { partId: "the-game", itemId: "q1", cell: "S" }, LATER);
    expect(partStatus(retake.parts["the-game"])).toBe("in-progress");
    expect(finishedOnce(retake.parts["the-game"])).toBe(true);
  });

  it("closing a part twice changes nothing", () => {
    const done = finishedValue(answered(6), "the-game", LATER);
    expect(finishedValue(done, "the-game", "2026-11-30T00:00:00.000Z")).toBe(done);
  });
});

describe("conceptStates and effectiveState", () => {
  const ITEMS = [
    { id: "q1", concept: "pitch-dimensions" },
    { id: "q2", concept: "pitch-dimensions" },
    { id: "q3", concept: "offside-position" },
    { id: "q4", concept: "offside-position" },
  ];

  it("derives every state from the latest cells and never stores it", () => {
    let value = emptyPlacement();
    value = applyAnswer(value, { partId: "the-game", itemId: "q1", cell: "S" }, AT);
    value = applyAnswer(value, { partId: "the-game", itemId: "q2", cell: "S" }, AT);
    value = applyAnswer(value, { partId: "the-game", itemId: "q3", cell: "M" }, AT);
    const states = conceptStates(value, ITEMS);
    expect(states["pitch-dimensions"]).toMatchObject({ state: "known", overridden: false });
    expect(states["offside-position"]).toMatchObject({ state: "shaky", misconception: true });
    expect(JSON.stringify(value)).not.toContain("known");
  });

  it("a concept with no answer is not-checked", () => {
    expect(conceptStates(emptyPlacement(), ITEMS)["pitch-dimensions"]?.state).toBe("not-checked");
  });

  it("an override wins and is flagged; removing it returns the derived state", () => {
    expect(effectiveState("shaky", "known")).toEqual({ state: "known", overridden: true });
    expect(effectiveState("known", "new")).toEqual({ state: "new", overridden: true });
    expect(effectiveState("shaky", undefined)).toEqual({ state: "shaky", overridden: false });
    let value = applyAnswer(emptyPlacement(), { partId: "the-game", itemId: "q1", cell: "W" }, AT);
    value = { ...value, overrides: { "pitch-dimensions": "known" } };
    expect(conceptStates(value, ITEMS)["pitch-dimensions"]).toMatchObject({
      state: "known",
      derived: "new",
      overridden: true,
    });
    const { overrides: _gone, ...rest } = value;
    expect(conceptStates({ ...rest, overrides: {} }, ITEMS)["pitch-dimensions"]).toMatchObject({
      state: "new",
      overridden: false,
    });
  });
});

describe("placementOverall (the Track 0 page badge, 07-16)", () => {
  const PARTS = [
    "the-game",
    "space-and-phases",
    "watching-and-analysis",
    "scouting-and-data",
  ] as const;

  it("is none for a learner who has not answered", () => {
    expect(placementOverall(emptyPlacement())).toBe("none");
  });

  it("is in-progress after any answer, even in one part", () => {
    expect(placementOverall(answered(1))).toBe("in-progress");
  });

  it("stays in-progress while a part is unfinished, and when only some parts are finished", () => {
    let value = finishedValue(answered(6), "the-game", LATER);
    expect(placementOverall(value)).toBe("in-progress");
    for (const id of PARTS.slice(1, 3)) {
      value = finishedValue(
        applyAnswer(value, { partId: id, itemId: "a1", cell: "S" }, AT),
        id,
        LATER,
      );
    }
    expect(placementOverall(value)).toBe("in-progress");
  });

  it("is finished once all four parts were finished at least once", () => {
    let value = emptyPlacement();
    for (const id of PARTS) {
      value = finishedValue(
        applyAnswer(value, { partId: id, itemId: "a1", cell: "S" }, AT),
        id,
        LATER,
      );
    }
    expect(placementOverall(value)).toBe("finished");
  });

  it("keeps finished while a part is retaken", () => {
    let value = emptyPlacement();
    for (const id of PARTS) {
      value = finishedValue(
        applyAnswer(value, { partId: id, itemId: "a1", cell: "S" }, AT),
        id,
        LATER,
      );
    }
    value = applyAnswer(value, { partId: "the-game", itemId: "a2", cell: "G" }, AT);
    expect(placementOverall(value)).toBe("finished");
  });
});
