// @vitest-environment node
// The tap the reveal screen reads back: the latest stored `tap-pitch` attempt of one item.
import { describe, expect, it } from "vitest";
import { latestTap, readLastTap } from "./lastTap.ts";
import type { AttemptRow } from "./schema.ts";
import { testStore } from "./testing.ts";

const attempt = (over: Partial<Extract<AttemptRow, { kind: "tap-pitch" }>>): AttemptRow => ({
  kind: "tap-pitch",
  lessonId: "fx-pitch-answers",
  itemId: "q-tap-next-pass",
  skills: ["pitch-areas"],
  correct: false,
  ms: 900,
  at: "2026-11-29T10:00:00.000Z",
  tap: { x: 70, y: 30 },
  ...over,
});

describe("latestTap", () => {
  it("is null with no attempt, a different item, another lesson or no stored tap", () => {
    expect(latestTap([], "fx-pitch-answers", "q-tap-next-pass")).toBeNull();
    const rows = [
      attempt({ itemId: "other" }),
      attempt({ lessonId: "other-lesson" }),
      attempt({ tap: undefined }),
    ];
    expect(latestTap(rows, "fx-pitch-answers", "q-tap-next-pass")).toBeNull();
  });

  it("takes the latest attempt of the item", () => {
    const rows = [
      attempt({ at: "2026-11-29T10:05:00.000Z", tap: { x: 80, y: 20 } }),
      attempt({ at: "2026-11-29T10:00:00.000Z", tap: { x: 70, y: 30 } }),
    ];
    expect(latestTap(rows, "fx-pitch-answers", "q-tap-next-pass")).toEqual({ x: 80, y: 20 });
  });
});

describe("readLastTap", () => {
  it("reads it from a store, and gives null for an empty one", async () => {
    const store = await testStore();
    expect(await readLastTap("fx-pitch-answers", "q-tap-next-pass", store)).toBeNull();
    await store.attempts.add(attempt({}));
    expect(await readLastTap("fx-pitch-answers", "q-tap-next-pass", store)).toEqual({
      x: 70,
      y: 30,
    });
  });
});
