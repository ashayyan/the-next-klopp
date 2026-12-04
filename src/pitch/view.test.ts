import { describe, expect, it } from "vitest";
import {
  applyMatrix,
  autoOrientation,
  canonicalToScreen,
  canvasMatrix,
  invertMatrix,
  makeView,
  type Orientation,
  screenToCanonical,
  sizeInMetres,
} from "./view.ts";

/** Small seeded PRNG (mulberry32) so the random round-trip points are reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const base = { length: 105, width: 68, runoff: 3, cssWidth: 960 } as const;

describe("makeView", () => {
  it("horizontal: run-off viewBox, no group transform, uniform scale", () => {
    const v = makeView({ ...base, orientation: "horizontal" });
    const s = 960 / 111;
    expect(v.viewBox).toBe("-3 -3 111 74");
    expect(v.vbWidth).toBe(111);
    expect(v.vbHeight).toBe(74);
    expect(v.groupTransform).toBeUndefined();
    expect(v.pxPerMetre).toBeCloseTo(s, 12);
    expect(v.cssHeight).toBeCloseTo(s * 74, 9);
    const [a, b, c, d, e, f] = v.cssMatrix;
    expect([b, c]).toEqual([0, 0]);
    expect(a).toBeCloseTo(s, 12);
    expect(d).toBeCloseTo(s, 12);
    expect(e).toBeCloseTo(s * 3, 12);
    expect(f).toBeCloseTo(s * 3, 12);
  });

  it("vertical: swapped viewBox and the rotate group matrix", () => {
    const v = makeView({ ...base, orientation: "vertical" });
    const s = 960 / 74;
    expect(v.viewBox).toBe("-3 -3 74 111");
    expect(v.groupTransform).toBe("matrix(0 -1 1 0 0 105)");
    expect(v.pxPerMetre).toBeCloseTo(s, 12);
    const [a, b, c, d, e, f] = v.cssMatrix;
    expect(a).toBe(0);
    expect(d).toBe(0);
    expect(b).toBeCloseTo(-s, 12);
    expect(c).toBeCloseTo(s, 12);
    expect(e).toBeCloseTo(s * 3, 12);
    expect(f).toBeCloseTo(s * 108, 12);
  });
});

describe("makeView with a fixed frame (07-04)", () => {
  const framed = {
    length: 90,
    width: 45,
    runoff: 3,
    cssWidth: 960,
    frame: { length: 120, width: 90 },
  };

  it("horizontal: the viewBox covers the frame, the origin stays at the pitch's top-left corner", () => {
    const v = makeView({ ...framed, orientation: "horizontal" });
    const s = 960 / 126;
    expect(v.viewBox).toBe("-3 -3 126 96");
    expect(v.groupTransform).toBeUndefined();
    expect(v.pxPerMetre).toBeCloseTo(s, 12);
    const origin = canonicalToScreen(v, { x: 0, y: 0 });
    const corner = canonicalToScreen(v, { x: 90, y: 45 });
    expect(origin.x).toBeCloseTo(s * 3, 9);
    expect(origin.y).toBeCloseTo(s * 3, 9);
    expect(corner.x).toBeCloseTo(s * 93, 9);
    expect(corner.y).toBeCloseTo(s * 48, 9);
  });

  it("vertical: the origin sits at the pitch's bottom-left, the corner moves up and right", () => {
    const v = makeView({ ...framed, orientation: "vertical" });
    const s = 960 / 96;
    expect(v.viewBox).toBe("-3 -3 96 126");
    expect(v.groupTransform).toBe("matrix(0 -1 1 0 0 120)");
    const origin = canonicalToScreen(v, { x: 0, y: 0 });
    const corner = canonicalToScreen(v, { x: 90, y: 45 });
    expect(origin.x).toBeCloseTo(s * 3, 9);
    expect(origin.y).toBeCloseTo(s * 123, 9);
    expect(corner.x).toBeCloseTo(s * 48, 9);
    expect(corner.y).toBeCloseTo(s * 33, 9);
  });

  it("does not rescale while the pitch grows inside the frame", () => {
    for (const orientation of ["horizontal", "vertical"] as const) {
      const small = makeView({ ...framed, orientation });
      const big = makeView({ ...framed, length: 120, width: 90, orientation });
      expect(big.viewBox).toBe(small.viewBox);
      expect(big.pxPerMetre).toBe(small.pxPerMetre);
      expect(big.cssMatrix).toEqual(small.cssMatrix);
    }
  });

  it("screen and canonical round trip through the framed matrix", () => {
    for (const orientation of ["horizontal", "vertical"] as const) {
      const v = makeView({ ...framed, orientation });
      const back = screenToCanonical(
        v,
        ...(Object.values(canonicalToScreen(v, { x: 100, y: 60 })) as [number, number]),
      );
      expect(back.x).toBeCloseTo(100, 9);
      expect(back.y).toBeCloseTo(60, 9);
    }
  });

  it("a frame smaller than the pitch is ignored (the pitch is the stage)", () => {
    const v = makeView({
      length: 105,
      width: 68,
      runoff: 3,
      cssWidth: 960,
      orientation: "horizontal",
      frame: { length: 50, width: 30 },
    });
    expect(v.viewBox).toBe("-3 -3 111 74");
  });

  it("no frame keeps today's numbers", () => {
    const v = makeView({ ...base, orientation: "horizontal" });
    expect(v.viewBox).toBe("-3 -3 111 74");
  });
});

describe("makeView with a crop (08-04, ADR 0023)", () => {
  const crop = { from: 40, to: 105 };

  it("no crop keeps every number the view had before (pinned)", () => {
    const h = makeView({ ...base, orientation: "horizontal" });
    expect(h.viewBox).toBe("-3 -3 111 74");
    expect(h.cssMatrix).toEqual([960 / 111, 0, 0, 960 / 111, (960 / 111) * 3, (960 / 111) * 3]);
    const v = makeView({ ...base, orientation: "vertical" });
    expect(v.viewBox).toBe("-3 -3 74 111");
    expect(v.groupTransform).toBe("matrix(0 -1 1 0 0 105)");
    expect(v.cssMatrix).toEqual([0, -(960 / 74), 960 / 74, 0, (960 / 74) * 3, (960 / 74) * 108]);
    // A crop over the whole stage is the same view.
    const whole = makeView({ ...base, orientation: "horizontal", crop: { from: 0, to: 105 } });
    expect(whole.viewBox).toBe(h.viewBox);
    expect(whole.cssMatrix).toEqual(h.cssMatrix);
  });

  it("horizontal: x 40 is the left edge, the goal-line end keeps its run-off", () => {
    const v = makeView({ ...base, orientation: "horizontal", crop });
    const s = 960 / 68; // 65 m of pitch plus the 3 m run-off at the goal line
    expect(v.viewBox).toBe("40 -3 68 74");
    expect(v.vbWidth).toBe(68);
    expect(v.pxPerMetre).toBeCloseTo(s, 12);
    expect(canonicalToScreen(v, { x: 40, y: 0 }).x).toBeCloseTo(0, 9);
    expect(canonicalToScreen(v, { x: 105, y: 0 }).x).toBeCloseTo(s * 65, 9);
    expect(canonicalToScreen(v, { x: 105, y: 0 }).x + s * 3).toBeCloseTo(960, 9);
    expect(canonicalToScreen(v, { x: 60, y: 10 }).y).toBeCloseTo(s * 13, 9);
  });

  it("vertical: x 40 is the bottom edge, x 105 is s * 3 below the top", () => {
    const v = makeView({ ...base, orientation: "vertical", crop });
    const s = 960 / 74;
    expect(v.viewBox).toBe("-3 -3 74 68");
    expect(v.groupTransform).toBe("matrix(0 -1 1 0 0 105)");
    expect(v.cssHeight).toBeCloseTo(s * 68, 9);
    expect(canonicalToScreen(v, { x: 40, y: 0 }).y).toBeCloseTo(v.cssHeight, 9);
    expect(canonicalToScreen(v, { x: 105, y: 0 }).y).toBeCloseTo(s * 3, 9);
  });

  it("a cut at both ends has no run-off and fills the width", () => {
    const v = makeView({ ...base, orientation: "horizontal", crop: { from: 30, to: 70 } });
    expect(v.viewBox).toBe("30 -3 40 74");
    expect(canonicalToScreen(v, { x: 30, y: 0 }).x).toBeCloseTo(0, 9);
    expect(canonicalToScreen(v, { x: 70, y: 0 }).x).toBeCloseTo(960, 9);
  });

  it("the inverse transform round-trips canonical points in both orientations", () => {
    for (const orientation of ["horizontal", "vertical"] as const) {
      const v = makeView({ ...base, orientation, crop });
      const rand = mulberry32(8);
      for (let i = 0; i < 50; i += 1) {
        const p = { x: 40 + rand() * 65, y: rand() * 68 };
        const s = canonicalToScreen(v, p);
        const back = screenToCanonical(v, s.x, s.y);
        expect(back.x).toBeCloseTo(p.x, 9);
        expect(back.y).toBeCloseTo(p.y, 9);
      }
      // The view corners map back to the crop edges.
      const [a, b, c, d, e, f] = v.cssMatrix;
      const inv = invertMatrix([a, b, c, d, e, f]);
      const corner = applyMatrix(inv, { x: 0, y: orientation === "horizontal" ? 0 : v.cssHeight });
      expect(corner.x).toBeCloseTo(40, 9);
    }
  });

  it("crops inside a frame, and rejects a range the stage does not hold", () => {
    const v = makeView({
      length: 90,
      width: 45,
      runoff: 3,
      cssWidth: 960,
      orientation: "horizontal",
      frame: { length: 120, width: 90 },
      crop: { from: 60, to: 120 },
    });
    expect(v.viewBox).toBe("60 -3 63 96");
    for (const bad of [
      { from: -1, to: 50 },
      { from: 50, to: 50 },
      { from: 60, to: 40 },
      { from: 0, to: 106 },
    ]) {
      expect(() => makeView({ ...base, orientation: "horizontal", crop: bad })).toThrow(/crop/);
    }
  });
});

describe("matrix helpers", () => {
  it("invertMatrix undoes applyMatrix", () => {
    const m = [2, 0.5, -1, 3, 7, -4] as const;
    const p = applyMatrix(invertMatrix(m), applyMatrix(m, { x: 1.25, y: -8 }));
    expect(p.x).toBeCloseTo(1.25, 12);
    expect(p.y).toBeCloseTo(-8, 12);
  });
});

describe("screen and canonical round trip", () => {
  for (const orientation of ["horizontal", "vertical"] as Orientation[]) {
    it(`returns 200 seeded random points within 1e-9 (${orientation})`, () => {
      const rand = mulberry32(20261128);
      const v = makeView({ ...base, orientation, cssWidth: 343 + rand() * 1000 });
      for (let i = 0; i < 200; i++) {
        const p = { x: -3 + rand() * 111, y: -3 + rand() * 74 };
        const s = canonicalToScreen(v, p);
        const back = screenToCanonical(v, s.x, s.y);
        expect(Math.abs(back.x - p.x)).toBeLessThan(1e-9);
        expect(Math.abs(back.y - p.y)).toBeLessThan(1e-9);
      }
    });

    it(`reads the left penalty mark as x 11.00, y 34.00 (${orientation})`, () => {
      const v = makeView({ ...base, orientation });
      const s = canonicalToScreen(v, { x: 11, y: 34 });
      const p = screenToCanonical(v, s.x, s.y);
      expect(p.x.toFixed(2)).toBe("11.00");
      expect(p.y.toFixed(2)).toBe("34.00");
    });
  }

  it("vertical: canonical x runs up the screen (attack ltr goes up)", () => {
    const v = makeView({ ...base, orientation: "vertical" });
    const ownGoal = canonicalToScreen(v, { x: 0, y: 34 });
    const otherGoal = canonicalToScreen(v, { x: 105, y: 34 });
    expect(ownGoal.y).toBeGreaterThan(otherGoal.y);
    expect(ownGoal.x).toBeCloseTo(otherGoal.x, 9);
  });

  it("horizontal: the field's top-left corner sits one run-off in from the container", () => {
    const v = makeView({ ...base, orientation: "horizontal" });
    const corner = canonicalToScreen(v, { x: 0, y: 0 });
    expect(corner.x).toBeCloseTo(3 * v.pxPerMetre, 9);
    expect(corner.y).toBeCloseTo(3 * v.pxPerMetre, 9);
  });
});

describe("canvasMatrix", () => {
  it("scales every entry of the CSS matrix by devicePixelRatio", () => {
    for (const orientation of ["horizontal", "vertical"] as Orientation[]) {
      const v = makeView({ ...base, orientation });
      expect(canvasMatrix(v, 2)).toEqual(v.cssMatrix.map((n) => n * 2));
      expect(canvasMatrix(v, 1)).toEqual([...v.cssMatrix]);
    }
  });
});

describe("sizeInMetres", () => {
  it("clamps a 2 m disc to 20 px on a small pitch", () => {
    const pxPerMetre = 3; // 2 m = 6 px, below the 20 px floor
    expect(sizeInMetres(20, 2.0, 28, pxPerMetre) * pxPerMetre).toBeCloseTo(20, 12);
  });

  it("clamps a 2 m disc to 28 px on a large pitch", () => {
    const pxPerMetre = 30; // 2 m = 60 px, above the 28 px ceiling
    expect(sizeInMetres(20, 2.0, 28, pxPerMetre) * pxPerMetre).toBeCloseTo(28, 12);
  });

  it("keeps the true size in between", () => {
    expect(sizeInMetres(20, 2.0, 28, 12)).toBeCloseTo(2, 12);
  });
});

describe("autoOrientation", () => {
  it("is vertical below 480 px and horizontal from 480 px", () => {
    expect(autoOrientation(479)).toBe("vertical");
    expect(autoOrientation(480)).toBe("horizontal");
    expect(autoOrientation(343)).toBe("vertical");
  });
});
