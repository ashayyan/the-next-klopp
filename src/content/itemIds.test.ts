// itemIdsOf is the one read of the quiz item ids a step asks (ADR 0038): one id for the
// single-item interactions, every frame id in order for an offside-line judge step.
import { describe, expect, it } from "vitest";
import { ITEM_INTERACTIONS, itemIdsOf } from "./itemIds.ts";

describe("itemIdsOf", () => {
  it("reads the one item id of a single-item interaction", () => {
    for (const id of ["quiz-choice", "tap-pitch", "arrange-shape"]) {
      expect(itemIdsOf({ interaction: { id, props: { itemId: "q-a" } } })).toEqual(["q-a"]);
    }
  });

  it("reads every offside-line frame item id in frame order", () => {
    expect(
      itemIdsOf({
        interaction: {
          id: "offside-line",
          props: {
            frames: [
              { itemId: "q-frame-1" },
              { itemId: "q-frame-2" },
              { itemId: "q-frame-3" },
              { itemId: "q-frame-4" },
            ],
          },
        },
      }),
    ).toEqual(["q-frame-1", "q-frame-2", "q-frame-3", "q-frame-4"]);
  });

  it("reads defensively when props are absent or malformed", () => {
    expect(itemIdsOf({})).toEqual([]);
    expect(itemIdsOf({ interaction: { id: "unknown", props: { itemId: "q-a" } } })).toEqual([]);
    expect(itemIdsOf({ interaction: { id: "quiz-choice", props: {} } })).toEqual([]);
    expect(itemIdsOf({ interaction: { id: "offside-line", props: {} } })).toEqual([]);
    expect(
      itemIdsOf({
        interaction: {
          id: "offside-line",
          props: { frames: [{ itemId: "q-one" }, {}, null, { itemId: 4 }, { itemId: "q-two" }] },
        },
      }),
    ).toEqual(["q-one", "q-two"]);
  });

  it("registers offside-line as an item interaction without demoting the existing three", () => {
    for (const id of ["quiz-choice", "tap-pitch", "arrange-shape", "offside-line"]) {
      expect(ITEM_INTERACTIONS.has(id)).toBe(true);
    }
  });
});
