import { describe, expect, it } from "vitest";
import {
  allStagesSeen,
  type Box,
  clampStage,
  goTo,
  LAST_STAGE,
  type LoopState,
  markMoveMs,
  nextStage,
  pause,
  play,
  playIntervalMs,
  previousStage,
  railBrackets,
  STAGE_NAMES,
  START_STATE,
  setSpeed,
  stageAnnouncement,
  stageLayout,
  tick,
} from "./model.ts";

describe("stage names (from the runtime, not a copy)", () => {
  it("lists the eight Lesson Loop stages in order", () => {
    expect(STAGE_NAMES).toEqual([
      "Hook",
      "See it",
      "Touch it",
      "Predict",
      "Reveal",
      "Do it",
      "Lock it in",
      "Connect it",
    ]);
  });

  it("brackets Predict and Reveal as the one rail step the runtime makes of them", () => {
    expect(railBrackets()).toEqual([{ from: 3, to: 4, label: "One step on the rail: Predict" }]);
  });
});

describe("the stage driver", () => {
  it("stops at Connect it and at Hook", () => {
    expect(nextStage(7)).toBe(7);
    expect(nextStage(3)).toBe(4);
    expect(previousStage(0)).toBe(0);
    expect(previousStage(5)).toBe(4);
  });

  it("clamps any value to 0-7", () => {
    expect(clampStage(-3)).toBe(0);
    expect(clampStage(12)).toBe(7);
    expect(clampStage(Number.NaN)).toBe(0);
    expect(clampStage(2.6)).toBe(3);
  });

  it("opens at Hook with nothing moving", () => {
    expect(START_STATE).toEqual({ stage: 0, seen: 1, playing: false, speed: 1 });
  });

  it("plays one stage at a time, stops on Connect it and never wraps to Hook", () => {
    let s: LoopState = play(START_STATE);
    expect(s.playing).toBe(true);
    for (let i = 1; i <= LAST_STAGE; i += 1) {
      s = tick(s);
      expect(s.stage).toBe(i);
    }
    expect(s.stage).toBe(7);
    expect(s.playing).toBe(false);
    expect(tick(s).stage).toBe(7);
    expect(play(s)).toEqual(s);
  });

  it("stops play on a manual move", () => {
    const s = goTo(play(START_STATE), 4);
    expect(s.stage).toBe(4);
    expect(s.playing).toBe(false);
    expect(pause(play(START_STATE)).playing).toBe(false);
  });

  it("ignores a timer that fires after a pause", () => {
    expect(tick(START_STATE)).toEqual(START_STATE);
  });

  it("is done once every stage has been shown", () => {
    let s = START_STATE;
    for (let i = 1; i < LAST_STAGE; i += 1) {
      s = goTo(s, i);
      expect(allStagesSeen(s)).toBe(false);
    }
    s = goTo(s, LAST_STAGE);
    expect(allStagesSeen(s)).toBe(true);
  });

  it("counts stages jumped to and walked back through", () => {
    let s = goTo(START_STATE, 7);
    for (let i = 6; i >= 1; i -= 1) s = goTo(s, i);
    expect(allStagesSeen(s)).toBe(true);
  });
});

describe("play timing", () => {
  it("advances every 3000 ms at 1x and every 6000 ms at 1/2", () => {
    expect(playIntervalMs(1)).toBe(3000);
    expect(playIntervalMs(0.5)).toBe(6000);
    expect(setSpeed(START_STATE, 0.5).speed).toBe(0.5);
  });

  it("moves the current mark in 0 ms under reduced motion", () => {
    expect(markMoveMs(true)).toBe(0);
    expect(markMoveMs(false)).toBe(160);
  });

  it("names the stage for the live region", () => {
    expect(stageAnnouncement(0)).toBe("Hook, stage 1 of 8");
    expect(stageAnnouncement(7)).toBe("Connect it, stage 8 of 8");
  });
});

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Distance from a point to the nearest point of a box (0 inside it). */
function distanceTo(box: Box, px: number, py: number): number {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.w));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.h));
  return Math.hypot(dx, dy);
}

/** Distance from a point to the farthest corner of a box. */
function farthest(box: Box, px: number, py: number): number {
  return Math.max(
    ...[box.x, box.x + box.w].flatMap((x) =>
      [box.y, box.y + box.h].map((y) => Math.hypot(x - px, y - py)),
    ),
  );
}

describe("stageLayout", () => {
  it("places the eight marks clockwise from 12 o'clock", () => {
    const l = stageLayout(720);
    expect(l.marks).toHaveLength(8);
    const [hook, see, touch] = l.marks;
    expect(hook?.x).toBeCloseTo(l.cx, 5);
    expect(hook?.y).toBeCloseTo(l.cy - l.r, 5);
    expect(see && see.x > l.cx && see.y < l.cy).toBe(true);
    expect(touch?.x).toBeCloseTo(l.cx + l.r, 5);
    expect(touch?.y).toBeCloseTo(l.cy, 5);
    expect(l.marks[4]?.y).toBeCloseTo(l.cy + l.r, 5);
    expect(l.marks[6]?.x).toBeCloseTo(l.cx - l.r, 5);
  });

  it("puts every label on the outer side of its mark", () => {
    for (const width of [343, 720, 1000]) {
      const l = stageLayout(width);
      for (const m of l.marks) {
        const mid = { x: m.box.x + m.box.w / 2, y: m.box.y + m.box.h / 2 };
        const outer = Math.hypot(mid.x - l.cx, mid.y - l.cy);
        expect(outer, `${m.name} at ${width}`).toBeGreaterThan(l.r);
      }
    }
  });

  it.each([343, 720, 1000])("keeps every text box apart and off the circle at %i px", (width) => {
    const l = stageLayout(width);
    const stageBoxes = l.marks.map((m) => ({ name: m.name, box: m.box, inside: false }));
    const boxes = [
      ...stageBoxes,
      { name: "bracket note", box: l.bracket.note.box, inside: false },
      { name: "next lesson", box: l.nextLesson.box, inside: false },
      { name: "reviews label", box: l.reviews.label.box, inside: true },
      { name: "reviews note", box: l.reviews.note.box, inside: true },
    ];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        if (!a || !b) continue;
        expect(overlap(a.box, b.box), `${a.name} overlaps ${b.name} at ${width}`).toBe(false);
      }
    }
    for (const { name, box, inside } of boxes) {
      if (inside) {
        // Inside the ring with a margin for the marks and the arcs.
        expect(farthest(box, l.cx, l.cy), `${name} crosses the ring at ${width}`).toBeLessThan(
          l.r - 8,
        );
      } else {
        // Outside the ring and the bracket arc, which sits 13 px beyond it (the note is further).
        const clear = name === "bracket note" ? l.r : l.r + 4;
        expect(distanceTo(box, l.cx, l.cy), `${name} touches the ring at ${width}`).toBeGreaterThan(
          clear,
        );
      }
      expect(box.x, `${name} leaves the left edge at ${width}`).toBeGreaterThanOrEqual(0);
      expect(box.y, `${name} leaves the top at ${width}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w, `${name} leaves the right edge at ${width}`).toBeLessThanOrEqual(
        l.width,
      );
      expect(box.y + box.h, `${name} leaves the bottom at ${width}`).toBeLessThanOrEqual(l.height);
    }
  });

  it("keeps the Reviews note off every mark and every stage label", () => {
    const l = stageLayout(343);
    for (const m of l.marks) {
      expect(distanceTo(l.reviews.note.box, m.x, m.y)).toBeGreaterThan(8);
    }
  });

  it("grows the ring with the stage and stops at 150 px", () => {
    expect(stageLayout(343).r).toBeLessThan(stageLayout(720).r);
    expect(stageLayout(2000).r).toBe(150);
  });

  it("returns the same drawing below the narrowest width (the SVG scales)", () => {
    expect(stageLayout(280)).toEqual(stageLayout(360));
  });

  it("draws eight arcs, the last one dashed", () => {
    const l = stageLayout(720);
    expect(l.arcs).toHaveLength(8);
    expect(l.arcs.filter((a) => a.dashed)).toHaveLength(1);
    expect(l.arcs[7]?.dashed).toBe(true);
    for (const a of l.arcs) expect(a.head.split(" ")).toHaveLength(3);
  });
});
