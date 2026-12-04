// PH-03: the pinch maths. The scale follows the finger distance within 1x to 4x, the point under
// the fingers stays under them, the zoomed layers never uncover the frame, and a pinch that ends
// near 1x snaps back to no zoom.
import { describe, expect, it } from "vitest";
import { clampZoom, MAX_ZOOM, NO_ZOOM, pinchZoom, settleZoom, zoomTransform } from "./pinchZoom.ts";

const W = 300;
const H = 400;

describe("pinch zoom", () => {
  it("doubles the scale when the fingers spread to twice the distance, about their midpoint", () => {
    const z = pinchZoom(
      { zoom: NO_ZOOM, distance: 100, mid: { x: 150, y: 200 } },
      200,
      {
        x: 150,
        y: 200,
      },
      W,
      H,
    );
    expect(z.scale).toBe(2);
    // The stage point (150, 200) is still under the midpoint: 150 * 2 + tx = 150.
    expect(z.tx).toBe(-150);
    expect(z.ty).toBe(-200);
  });

  it("stays within 1x and the maximum", () => {
    const start = { zoom: NO_ZOOM, distance: 100, mid: { x: 10, y: 10 } };
    expect(pinchZoom(start, 50, { x: 10, y: 10 }, W, H).scale).toBe(1);
    expect(pinchZoom(start, 1000, { x: 10, y: 10 }, W, H).scale).toBe(MAX_ZOOM);
  });

  it("never opens a gap at an edge", () => {
    expect(clampZoom({ scale: 2, tx: 50, ty: -900 }, W, H)).toEqual({
      scale: 2,
      tx: 0,
      ty: -400,
    });
  });

  it("snaps back to 1x below 1.1 and draws no transform unzoomed", () => {
    expect(settleZoom({ scale: 1.05, tx: -3, ty: -4 })).toEqual(NO_ZOOM);
    expect(settleZoom({ scale: 1.5, tx: -3, ty: -4 }).scale).toBe(1.5);
    expect(zoomTransform(NO_ZOOM)).toBeUndefined();
    expect(zoomTransform({ scale: 2, tx: -10, ty: -20 })).toBe("translate(-10px, -20px) scale(2)");
  });
});
