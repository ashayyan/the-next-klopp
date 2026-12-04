// Pinch-to-zoom on the pitch (PH-03; STYLE.md §6 "Touch behaviour"). Two fingers magnify the
// pitch about their midpoint and move it; one finger still scrolls the page (the container's
// `touch-action: pan-x pan-y`), so a pitch never traps the scroll. The zoom is a CSS transform on
// the layers inside the pitch frame: the view, the canonical coordinates and the pointer inverse
// (getScreenCTM, which includes CSS transforms) do not change, so drags stay exact while zoomed.
// Zoom is a magnifier only: every task works at 1x, and "Reset zoom" is one tap.

export interface Zoom {
  /** 1 (no zoom) to MAX_ZOOM. */
  scale: number;
  /** Translation in CSS pixels of the zoomed layers, origin at the frame's top-left corner. */
  tx: number;
  ty: number;
}

export const NO_ZOOM: Zoom = { scale: 1, tx: 0, ty: 0 };
export const MAX_ZOOM = 4;
/** A pinch that ends below this scale snaps back to 1x. */
export const SNAP_BELOW = 1.1;

export interface PinchStart {
  zoom: Zoom;
  /** Distance between the two fingers at the start, CSS pixels. */
  distance: number;
  /** Midpoint of the two fingers at the start, relative to the frame. */
  mid: { x: number; y: number };
}

/** Keeps the zoomed layers covering the frame: no gap may open at any edge. */
export function clampZoom(z: Zoom, width: number, height: number): Zoom {
  const scale = Math.min(MAX_ZOOM, Math.max(1, z.scale));
  const minX = width - width * scale;
  const minY = height - height * scale;
  return {
    scale,
    tx: Math.min(0, Math.max(minX, z.tx)),
    ty: Math.min(0, Math.max(minY, z.ty)),
  };
}

/**
 * The zoom while two fingers move: the scale follows the change of distance, and the stage point
 * that was under the starting midpoint stays under the current midpoint.
 */
export function pinchZoom(
  start: PinchStart,
  distance: number,
  mid: { x: number; y: number },
  width: number,
  height: number,
): Zoom {
  const ratio = start.distance > 0 ? distance / start.distance : 1;
  const scale = Math.min(MAX_ZOOM, Math.max(1, start.zoom.scale * ratio));
  // The stage point under the start midpoint, in unzoomed frame pixels.
  const px = (start.mid.x - start.zoom.tx) / start.zoom.scale;
  const py = (start.mid.y - start.zoom.ty) / start.zoom.scale;
  return clampZoom({ scale, tx: mid.x - px * scale, ty: mid.y - py * scale }, width, height);
}

/** The zoom kept when the fingers lift: a scale close to 1 snaps back to no zoom. */
export function settleZoom(z: Zoom): Zoom {
  return z.scale < SNAP_BELOW ? NO_ZOOM : z;
}

/** The CSS transform of the zoomed layers, or undefined at 1x so nothing changes unzoomed. */
export function zoomTransform(z: Zoom): string | undefined {
  if (z.scale === 1 && z.tx === 0 && z.ty === 0) return undefined;
  return `translate(${z.tx}px, ${z.ty}px) scale(${z.scale})`;
}
