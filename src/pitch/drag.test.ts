// Pure drag helpers: run-off clamp, 0.1 m rounding and the pointer-to-position rule.
import { describe, expect, it } from "vitest";
import {
  clampToRunoff,
  clientToCanonical,
  dragOutcome,
  dragPosition,
  nudge,
  nudgePosition,
  rootClientToCanonical,
  roundTenth,
} from "./drag.ts";
import { canonicalToScreen, invertMatrix, type Matrix, makeView } from "./view.ts";

const PITCH = { length: 105, width: 68 };

describe("clampToRunoff", () => {
  it("leaves a point inside the field alone", () => {
    expect(clampToRunoff({ x: 52.5, y: 34 }, PITCH)).toEqual({ x: 52.5, y: 34 });
  });

  it("allows the exact run-off edge on every side (inclusive)", () => {
    expect(clampToRunoff({ x: -3, y: -3 }, PITCH)).toEqual({ x: -3, y: -3 });
    expect(clampToRunoff({ x: 108, y: 71 }, PITCH)).toEqual({ x: 108, y: 71 });
  });

  it("clamps each corner beyond the run-off", () => {
    expect(clampToRunoff({ x: -50, y: -50 }, PITCH)).toEqual({ x: -3, y: -3 });
    expect(clampToRunoff({ x: 500, y: -50 }, PITCH)).toEqual({ x: 108, y: -3 });
    expect(clampToRunoff({ x: 500, y: 500 }, PITCH)).toEqual({ x: 108, y: 71 });
    expect(clampToRunoff({ x: -50, y: 500 }, PITCH)).toEqual({ x: -3, y: 71 });
  });

  it("clamps one axis at a time", () => {
    expect(clampToRunoff({ x: 109, y: 34 }, PITCH)).toEqual({ x: 108, y: 34 });
    expect(clampToRunoff({ x: 50, y: -4 }, PITCH)).toEqual({ x: 50, y: -3 });
  });

  it("uses a custom run-off and the real pitch size", () => {
    expect(clampToRunoff({ x: 200, y: 200 }, { length: 100, width: 65 }, 2)).toEqual({
      x: 102,
      y: 67,
    });
  });
});

describe("roundTenth", () => {
  it("rounds to one decimal", () => {
    expect(roundTenth({ x: 11.04, y: 34.06 })).toEqual({ x: 11.0, y: 34.1 });
  });

  it("rounds a half up", () => {
    expect(roundTenth({ x: 11.05, y: 0 })).toEqual({ x: 11.1, y: 0 });
  });

  it("never returns negative zero", () => {
    const out = roundTenth({ x: -0.04, y: -0.01 });
    expect(Object.is(out.x, 0)).toBe(true);
    expect(Object.is(out.y, 0)).toBe(true);
  });

  it("keeps negative run-off positions", () => {
    expect(roundTenth({ x: -2.96, y: -3 })).toEqual({ x: -3.0, y: -3 });
  });
});

describe("dragPosition", () => {
  it("keeps the grab offset, then clamps and rounds", () => {
    expect(dragPosition({ x: 30.04, y: 20 }, { x: 1.5, y: -0.5 }, PITCH)).toEqual({
      x: 31.5,
      y: 19.5,
    });
  });

  it("clamps to the run-off", () => {
    expect(dragPosition({ x: 200, y: -20 }, { x: 0, y: 0 }, PITCH)).toEqual({ x: 108, y: -3 });
  });
});

const horizontal = makeView({
  length: 105,
  width: 68,
  runoff: 3,
  orientation: "horizontal",
  cssWidth: 960,
});
const vertical = makeView({
  length: 105,
  width: 68,
  runoff: 3,
  orientation: "vertical",
  cssWidth: 343,
});

describe("nudge in screen directions", () => {
  it("horizontal: right and down are +x and +y", () => {
    expect(nudge(horizontal, "ArrowRight", false)).toEqual({ dx: 1, dy: 0 });
    expect(nudge(horizontal, "ArrowDown", false)).toEqual({ dx: 0, dy: 1 });
    expect(nudge(horizontal, "ArrowLeft", false)).toEqual({ dx: -1, dy: 0 });
    expect(nudge(horizontal, "ArrowUp", false)).toEqual({ dx: 0, dy: -1 });
  });

  it("horizontal: Shift makes the step 5 m", () => {
    expect(nudge(horizontal, "ArrowLeft", true)).toEqual({ dx: -5, dy: 0 });
    expect(nudge(horizontal, "ArrowDown", true)).toEqual({ dx: 0, dy: 5 });
  });

  it("vertical: canonical x runs up the screen, so ArrowUp is +x", () => {
    expect(nudge(vertical, "ArrowUp", false)).toEqual({ dx: 1, dy: 0 });
    expect(nudge(vertical, "ArrowDown", false)).toEqual({ dx: -1, dy: 0 });
  });

  it("vertical: ArrowRight is +y and ArrowLeft is -y", () => {
    expect(nudge(vertical, "ArrowRight", false)).toEqual({ dx: 0, dy: 1 });
    expect(nudge(vertical, "ArrowLeft", true)).toEqual({ dx: 0, dy: -5 });
  });

  it("the step is in metres whatever the zoom", () => {
    const small = makeView({
      length: 105,
      width: 68,
      runoff: 3,
      orientation: "vertical",
      cssWidth: 200,
    });
    expect(nudge(small, "ArrowUp", true)).toEqual({ dx: 5, dy: 0 });
  });
});

describe("nudgePosition", () => {
  const args = { pitch: PITCH, runoff: 3 } as const;

  it("moves, clamps and rounds like a drag", () => {
    expect(nudgePosition({ x: 10.04, y: 20 }, horizontal, "ArrowRight", false, args)).toEqual({
      x: 11,
      y: 20,
    });
    expect(nudgePosition({ x: 107.5, y: 20 }, horizontal, "ArrowRight", false, args)).toEqual({
      x: 108,
      y: 20,
    });
    expect(nudgePosition({ x: 108, y: 20 }, horizontal, "ArrowRight", true, args)).toEqual({
      x: 108,
      y: 20,
    });
  });

  it("clamps in the vertical orientation too", () => {
    expect(nudgePosition({ x: 50, y: 70.5 }, vertical, "ArrowRight", false, args)).toEqual({
      x: 50,
      y: 71,
    });
  });
});

describe("clientToCanonical (the one pointer conversion Pitch and useDraggableEntity share)", () => {
  // The container sits at client (40, 90); the screen matrix of the canonical-root group is the
  // view's CSS matrix shifted by that offset, and its inverse is what getScreenCTM().inverse() gives.
  const OFFSET = { x: 40, y: 90 };
  function inverseOf(view: ReturnType<typeof makeView>) {
    const [a, b, c, d, e, f] = invertMatrix([...view.cssMatrix] as unknown as Matrix);
    return { a, b, c, d, e: e - a * OFFSET.x - c * OFFSET.y, f: f - b * OFFSET.x - d * OFFSET.y };
  }
  function clientOf(view: ReturnType<typeof makeView>, p: { x: number; y: number }) {
    const s = canonicalToScreen(view, p);
    return { x: s.x + OFFSET.x, y: s.y + OFFSET.y };
  }

  for (const orientation of ["horizontal", "vertical"] as const) {
    it(`maps a known client point to canonical metres, ${orientation}`, () => {
      const view = makeView({
        length: 105,
        width: 68,
        runoff: 3,
        orientation,
        cssWidth: orientation === "vertical" ? 343 : 840,
      });
      const inverse = inverseOf(view);
      for (const p of [
        { x: 0, y: 0 },
        { x: 52.5, y: 34 },
        { x: 105, y: 68 },
        { x: 11.3, y: 60.1 },
      ]) {
        const c = clientOf(view, p);
        const got = clientToCanonical(inverse, c.x, c.y);
        expect(got?.x).toBeCloseTo(p.x, 6);
        expect(got?.y).toBeCloseTo(p.y, 6);
      }
    });
  }

  it("vertical: the top of the screen is the attacking end (canonical x grows upward)", () => {
    const view = makeView({
      length: 105,
      width: 68,
      runoff: 3,
      orientation: "vertical",
      cssWidth: 343,
    });
    const inverse = inverseOf(view);
    const top = clientToCanonical(inverse, OFFSET.x + view.cssWidth / 2, OFFSET.y + 10);
    const bottom = clientToCanonical(
      inverse,
      OFFSET.x + view.cssWidth / 2,
      OFFSET.y + view.cssHeight - 10,
    );
    expect((top?.x ?? 0) > (bottom?.x ?? 0)).toBe(true);
  });

  it("returns null without a matrix and for a non-finite result (T-06-17)", () => {
    expect(clientToCanonical(null, 10, 10)).toBeNull();
    expect(clientToCanonical(undefined, 10, 10)).toBeNull();
    expect(clientToCanonical({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, Number.NaN, 4)).toBeNull();
    expect(
      clientToCanonical({ a: Number.POSITIVE_INFINITY, b: 0, c: 0, d: 1, e: 0, f: 0 }, 1, 1),
    ).toBeNull();
  });

  it("rootClientToCanonical reads the inverse of the root's screen matrix and tolerates a missing one", () => {
    const root = {
      getScreenCTM: () => ({
        a: 2,
        b: 0,
        c: 0,
        d: 2,
        e: 10,
        f: 20,
        inverse: () => ({ a: 0.5, b: 0, c: 0, d: 0.5, e: -5, f: -10 }),
      }),
    };
    expect(rootClientToCanonical(root, 30, 60)).toEqual({ x: 10, y: 20 });
    expect(rootClientToCanonical({ getScreenCTM: () => null }, 30, 60)).toBeNull();
    expect(rootClientToCanonical(null, 30, 60)).toBeNull();
  });
});

describe("dragOutcome", () => {
  it("is a tap when pointer-up follows pointer-down with no move", () => {
    expect(dragOutcome({ x: 20, y: 30 }, { x: 20, y: 30 })).toBe("tap");
  });

  it("is an end when a move happened, even a small one", () => {
    expect(dragOutcome({ x: 20, y: 30 }, { x: 20.1, y: 30 })).toBe("end");
    expect(dragOutcome({ x: 20, y: 30 }, { x: 20, y: 29.9 })).toBe("end");
  });
});
