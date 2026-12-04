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
import { ballDiameter, discDiameter, GLYPH_TEXT_PX, unitsPerPx } from "./glyphSize.ts";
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

/**
 * The attacker the offside call is about: the one orange thing in a position or judge frame
 * (08.1-UI-SPEC "Reserved orange"). `x` is the canonical x of the foremost counting body part, so
 * the disc centre sits one radius behind it in the attacking direction (positive canonical x).
 */
export function OffsideAttackerGlyph({ x, y, number }: { x: number; y: number; number: number }) {
  const { view, upright } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const d = discDiameter(view.pxPerMetre);
  const cx = x - d / 2;
  return (
    <g data-glyph="offside-attacker">
      <circle
        data-part="offside-attacker-disc"
        cx={cx}
        cy={y}
        r={d / 2}
        fill="var(--accent)"
        stroke="var(--ball-ring)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={cx}
        y={y}
        transform={upright(cx, y)}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={GLYPH_TEXT_PX * u}
        fontWeight={600}
        fill="var(--accent-ink)"
        style={{ fontFamily: "var(--font-sans)", userSelect: "none" }}
      >
        {number}
      </text>
    </g>
  );
}

/**
 * The foremost counting part of the attacker: a 2 px chalk line through the disc's front edge,
 * perpendicular to the attacking direction and the disc diameter plus 8 px long.
 */
export function LeadingPartGlyph({ x, y }: { x: number; y: number }) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const half = (discDiameter(view.pxPerMetre) + 8 * u) / 2;
  return (
    <g data-glyph="leading-part">
      <line
        data-part="leading-part-line"
        x1={x}
        y1={y - half}
        x2={x}
        y2={y + half}
        stroke="var(--ink)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** The ball where it is played: ball-sized chalk ring and centre dot, never the orange ball token. */
export function BallPlayedGlyph({ x, y }: { x: number; y: number }) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  return (
    <g data-glyph="ball-played">
      <circle
        data-part="ball-played-ring"
        cx={x}
        cy={y}
        r={ballDiameter(view.pxPerMetre) / 2}
        fill="var(--pitch-surface)"
        stroke="var(--ink)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <circle data-part="ball-played-centre" cx={x} cy={y} r={u} fill="var(--ink)" stroke="none" />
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

export function OffsideAttackerSwatch() {
  return (
    <SwatchFrame>
      <g data-glyph="offside-attacker">
        <circle
          cx={12}
          cy={10}
          r={7}
          fill="var(--accent)"
          stroke="var(--ball-ring)"
          strokeWidth={2}
        />
        <text
          x={12}
          y={10}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={9}
          fontWeight={600}
          fill="var(--accent-ink)"
          style={{ fontFamily: "var(--font-sans)", userSelect: "none" }}
        >
          9
        </text>
      </g>
    </SwatchFrame>
  );
}

export function LeadingPartSwatch() {
  return (
    <SwatchFrame>
      <g data-glyph="leading-part">
        <line x1={16} y1={3} x2={16} y2={17} stroke="var(--ink)" strokeWidth={2} />
      </g>
    </SwatchFrame>
  );
}

export function BallPlayedSwatch() {
  return (
    <SwatchFrame>
      <g data-glyph="ball-played">
        <circle
          cx={16}
          cy={10}
          r={6}
          fill="var(--pitch-surface)"
          stroke="var(--ink)"
          strokeWidth={2}
        />
        <circle data-part="ball-played-centre" cx={16} cy={10} r={1} fill="var(--ink)" />
      </g>
    </SwatchFrame>
  );
}
