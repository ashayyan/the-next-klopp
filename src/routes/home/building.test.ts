// The building state (Phase 12): marks per micro-lesson from real progress, one next track.
import { describe, expect, it } from "vitest";
import { FLOORS } from "./building.generated.ts";
import { buildingState, figure, trackCode } from "./building.ts";

describe("buildingState", () => {
  it("marks finished, built and coming micro-lessons, and finds the next track", () => {
    const state = buildingState({
      floors: FLOORS,
      finished: new Set(["how-the-app-works"]),
      built: [
        { id: "how-the-app-works", track: "t00-start-here" },
        { id: "the-lesson-loop", track: "t00-start-here" },
        { id: "pitch-dimensions", track: "t01-the-game" },
      ],
      nextLessonId: "pitch-dimensions",
    });
    const t0 = state.floors[0]?.tracks.find((t) => t.n === 0);
    expect(t0?.marks.slice(0, 3)).toEqual(["done", "open", "todo"]);
    expect(t0?.href).toBe("/tracks/t00-start-here");
    expect(state.nextTrack?.n).toBe(1);
    expect(state.nextFloor).toBe(0);
    expect(state.totals.done).toBe(1);
    expect(state.totals.open).toBe(3);
    expect(state.totals.tracks).toBe(47);
    expect(state.floors.flatMap((f) => f.tracks).filter((t) => t.next)).toHaveLength(1);
  });

  it("has no next track and no links when nothing is built", () => {
    const state = buildingState({
      floors: FLOORS,
      finished: new Set(),
      built: [],
      nextLessonId: null,
    });
    expect(state.nextFloor).toBe(-1);
    expect(state.floors.flatMap((f) => f.tracks).every((t) => t.href === null)).toBe(true);
  });

  it("prints codes and thousands the way the drawings do", () => {
    expect(trackCode(1)).toBe("T01");
    expect(figure(1180)).toBe("1 180");
  });
});
