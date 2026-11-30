// The Law notation (ADR 0023): two glyphs that come from a law interaction's state, not from scene
// data, so they have their own registry (`lawRegistry.ts`) beside the scene, answer and size ones.
//
//   offside-line  the line a player must be level with or behind: 2 px --pitch-line, dashes 8 4,
//                 touchline to touchline, with an optional chip. Dashed --pitch-line always means
//                 "a rule's limit" (the same family as `size-bound`, ADR 0016); the two never share
//                 a screen.
//   arm-zone      the part of the body that never counts: a 1.5 px dashed --ink-muted outline and
//                 no fill, so it can never read as a team, a zone or an answer.
//
// Only --pitch-line and --ink-muted are used here (plus the chip's own tokens). Every pixel size
// lives in this file and goes through `unitsPerPx`, never in a class name.
import type { ReactNode } from "react";
import { usePitch } from "../Pitch.tsx";
import { canonicalToScreen, screenToCanonical } from "../view.ts";
import { unitsPerPx } from "./glyphSize.ts";
import { Chip } from "./MarkGlyphs.tsx";
import { chipSizePx, placeChip } from "./placement.ts";
import { SwatchFrame } from "./Swatch.tsx";

/** The offside line: 2 px, dashes of 8 px with 4 px gaps (08-UI-SPEC, Color table). */
export const OFFSIDE_LINE_DASH = "8 4";
/** The arm outline: 1.5 px, dashes of 4 px with 3 px gaps. */
export const ARM_ZONE_DASH = "4 3";

/**
 * The offside line in user units: a straight line at canonical x from y = 0 to y = `span` (the
 * pitch width, touchline to touchline). The chip, when there is one, is passed as children so it
 * sits inside the same `data-glyph` group.
 */
export function OffsideLineShape({
  x,
  span,
  children,
}: {
  x: number;
  span: number;
  children?: ReactNode;
}) {
  return (
    <g data-glyph="offside-line">
      <line
        data-part="offside-line"
        x1={x}
        y1={0}
        x2={x}
        y2={span}
        stroke="var(--pitch-line)"
        strokeWidth={2}
        strokeDasharray={OFFSIDE_LINE_DASH}
        vectorEffect="non-scaling-stroke"
      />
      {children}
    </g>
  );
}

/**
 * The offside line across the whole pitch at canonical x metres. `label` is the chip text the
 * lesson passes ("Offside line", or a year's rule); it is never computed here. The chip is placed
 * by the chip rule in screen pixels, so it stays inside the pitch in both orientations.
 */
export function OffsideLineGlyph({ x, label }: { x: number; label?: string }) {
  const { view, orientation, width } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  let chip = null;
  if (label) {
    // Anchor the chip at the touchline end of the line; placement moves it inside the pitch.
    const centre = placeChip({
      anchor: canonicalToScreen(view, { x, y: 0 }),
      ...chipSizePx(label),
      view,
    });
    const c = screenToCanonical(view, centre.x, centre.y);
    chip = (
      <Chip
        x={c.x}
        y={c.y}
        text={label}
        u={u}
        orientation={orientation}
        anchor="centre"
        part="offside-line-label"
      />
    );
  }
  return (
    <OffsideLineShape x={x} span={width}>
      {chip}
    </OffsideLineShape>
  );
}

/**
 * An arm outline in metres: a capsule of `thickness` along the segment from `from` to `to`, drawn as
 * a dashed --ink-muted outline with no fill. It needs no pitch, so the close-up inset can draw it in
 * its own 1 m window.
 */
export function ArmZoneShape({
  from,
  to,
  thickness,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  thickness: number;
}) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const cx = (from.x + to.x) / 2;
  const cy = (from.y + to.y) / 2;
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return (
    <g data-glyph="arm-zone">
      <rect
        data-part="arm-outline"
        x={cx - (length + thickness) / 2}
        y={cy - thickness / 2}
        width={length + thickness}
        height={thickness}
        rx={thickness / 2}
        transform={`rotate(${angle} ${cx} ${cy})`}
        fill="none"
        stroke="var(--ink-muted)"
        strokeWidth={1.5}
        strokeDasharray={ARM_ZONE_DASH}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------
// Legend swatches, 32 x 20 px, one unit per pixel.

export function OffsideLineSwatch() {
  return (
    <SwatchFrame>
      <g data-glyph="offside-line">
        <line
          x1={16}
          y1={2}
          x2={16}
          y2={18}
          stroke="var(--pitch-line)"
          strokeWidth={2}
          strokeDasharray={OFFSIDE_LINE_DASH}
        />
      </g>
    </SwatchFrame>
  );
}

export function ArmZoneSwatch() {
  return (
    <SwatchFrame>
      <ArmZoneShape from={{ x: 9, y: 10 }} to={{ x: 23, y: 10 }} thickness={8} />
    </SwatchFrame>
  );
}
