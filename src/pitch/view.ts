// One view matrix for the SVG layers, the Canvas layer and the pointer inverse.
//
// The SVG user space is canonical metres. The run-off margin is a viewBox concern only, and the
// vertical orientation is a group transform inside a swapped viewBox, so data never changes with
// orientation (03-CONTEXT "Canonical coordinate system", 03-RESEARCH Pattern 4).

export type Orientation = "horizontal" | "vertical";

/** A 2x3 affine matrix in SVG order: [a, b, c, d, e, f] maps (x, y) to (a·x + c·y + e, b·x + d·y + f). */
export type Matrix = readonly [number, number, number, number, number, number];

export interface ViewInput {
  /** Field length in metres (along the touchline). */
  length: number;
  /** Field width in metres (along the goal line). */
  width: number;
  /** Run-off margin drawn around the field, in metres. */
  runoff: number;
  orientation: Orientation;
  /** Rendered width of the pitch container in CSS pixels. */
  cssWidth: number;
  /**
   * A fixed stage in metres (a frame) that is at least as big as the field. The viewBox is sized from
   * the frame, so the stage never rescales while the field changes size inside it; the canonical
   * origin stays at the field's own corner: top-left in horizontal, bottom-left in vertical
   * orientation (07-04, ADR 0016). Omitted: the viewBox follows the field, as before.
   */
  frame?: { length: number; width: number };
  /**
   * A cut of the stage along its length, in canonical x metres: only x from `from` to `to` is
   * visible (ADR 0023, the offside board). An end that is a real end of the stage (`from` 0, `to`
   * the stage length) keeps its run-off margin; a cut end has none, so canonical `from` sits on the
   * start edge of the view. The width axis, the orientation and the canonical coordinates do not
   * change: the crop only narrows the viewBox. Omitted: the whole stage, as before.
   */
  crop?: { from: number; to: number };
}

export interface View extends ViewInput {
  viewBox: string;
  vbWidth: number;
  vbHeight: number;
  cssHeight: number;
  /** CSS pixels per metre. */
  pxPerMetre: number;
  /** Transform for the canonical-root group; undefined in horizontal orientation. */
  groupTransform: string | undefined;
  /** Canonical metres to CSS pixels relative to the container top-left. */
  cssMatrix: Matrix;
}

export interface Pt {
  x: number;
  y: number;
}

export function makeView(input: ViewInput): View {
  const { length: L, width: W, runoff: r, orientation, cssWidth } = input;
  // The stage the viewBox covers: the field, or the larger frame it sits in.
  const FL = Math.max(L, input.frame?.length ?? L);
  const FW = Math.max(W, input.frame?.width ?? W);
  // The visible x range along the length: the whole stage plus run-off, or the crop (a cut end has
  // no run-off). Without a crop this is [-r, FL + r], which is every number the view had before.
  const crop = input.crop;
  if (crop !== undefined && !(crop.from >= 0 && crop.from < crop.to && crop.to <= FL)) {
    throw new Error(
      `crop must satisfy 0 <= from < to <= ${FL} (the stage length), got ${crop.from} to ${crop.to}`,
    );
  }
  const x0 = crop === undefined || crop.from <= 0 ? -r : crop.from;
  const x1 = crop === undefined || crop.to >= FL ? FL + r : crop.to;
  const extent = x1 - x0;
  if (orientation === "vertical") {
    const vbWidth = FW + 2 * r;
    const vbHeight = extent;
    const s = cssWidth / vbWidth;
    return {
      ...input,
      // Canonical x runs bottom to top, so the far end of the crop is the top of the view.
      viewBox: `${-r} ${FL - x1} ${vbWidth} ${vbHeight}`,
      vbWidth,
      vbHeight,
      cssHeight: s * vbHeight,
      pxPerMetre: s,
      // Canonical (x, y) to view (y, FL - x): canonical x runs bottom to top on screen.
      groupTransform: `matrix(0 -1 1 0 0 ${FL})`,
      cssMatrix: [0, -s, s, 0, s * r, s * x1],
    };
  }
  const vbWidth = extent;
  const vbHeight = FW + 2 * r;
  const s = cssWidth / vbWidth;
  return {
    ...input,
    viewBox: `${x0} ${-r} ${vbWidth} ${vbHeight}`,
    vbWidth,
    vbHeight,
    cssHeight: s * vbHeight,
    pxPerMetre: s,
    groupTransform: undefined,
    cssMatrix: [s, 0, 0, s, -s * x0, s * r],
  };
}

export function applyMatrix(m: Matrix, p: Pt): Pt {
  const [a, b, c, d, e, f] = m;
  return { x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f };
}

export function invertMatrix(m: Matrix): Matrix {
  const [a, b, c, d, e, f] = m;
  const det = a * d - b * c;
  if (det === 0) throw new Error("view matrix is not invertible");
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

/** Canonical metres to CSS pixels relative to the pitch container's top-left corner. */
export function canonicalToScreen(view: View, p: Pt): Pt {
  return applyMatrix(view.cssMatrix, p);
}

/** CSS pixels relative to the pitch container's top-left corner to canonical metres. */
export function screenToCanonical(view: View, cssX: number, cssY: number): Pt {
  return applyMatrix(invertMatrix(view.cssMatrix), { x: cssX, y: cssY });
}

/** The CSS matrix scaled to device pixels, ready for `ctx.setTransform(...canvasMatrix(view, dpr))`. */
export function canvasMatrix(view: View, dpr: number): Matrix {
  const [a, b, c, d, e, f] = view.cssMatrix;
  return [a * dpr, b * dpr, c * dpr, d * dpr, e * dpr, f * dpr];
}

/**
 * A size given in metres, clamped on screen to [minPx, maxPx], returned in metres.
 * Glyphs use it so a disc stays readable on a phone and does not bloat on a wide screen.
 */
export function sizeInMetres(minPx: number, metres: number, maxPx: number, pxPerMetre: number) {
  const px = Math.min(maxPx, Math.max(minPx, metres * pxPerMetre));
  return px / pxPerMetre;
}

/** Auto orientation: vertical when the stage column is narrower than 480 CSS pixels. */
export function autoOrientation(stageCssWidth: number): Orientation {
  return stageCssWidth < 480 ? "vertical" : "horizontal";
}
