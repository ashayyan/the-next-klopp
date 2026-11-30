// The pitch-size notation (ADR 0016): two glyphs that come from the `pitch-size` interaction's state,
// not from scene data, so they have their own registry beside the scene one and the answer one.
//
//   corner-handle  22 px square, radius 2 px, --label-bg fill, 2 px --highlight edge, a 1.5 px ink
//                  diagonal that points the way the pitch grows
//   size-bound     1.5 px dashed --pitch-line rectangle anchored at the pitch origin corner
//   zone-law1      the Law 1 corner zone: --zone-fill, short-dashed (4 3) --zone-line edge
//   zone-international  the international corner zone: --zone-fill, dash-dot (8 3 2 3) edge
//
// The two zones share the zone colour (one meaning: where the corner may sit) and differ by their
// edge dash, their chip and their own legend entry, never by colour alone (ADR 0021).
//
// Only --label-bg, --highlight, --ink and --pitch-line are used here. The handle uses the highlight
// colour as its edge only: a `pitch-size` screen draws no highlight ring and no answer-yours ring.
// Every pixel size lives in this file and goes through `unitsPerPx`, never in a class name.
import { usePitch } from "../Pitch.tsx";
import { unitsPerPx } from "./glyphSize.ts";
import { ZoneShape } from "./MarkGlyphs.tsx";
import { SwatchFrame } from "./Swatch.tsx";

/** The handle square in screen pixels (07-UI-SPEC: "22 px square"). */
export const CORNER_HANDLE_PX = 22;
/** The dashed outline: 5 px dash, 4 px gap, 1.5 px line. */
const BOUND_DASH = "5 4";
/** Edge dashes of the two corner zones (ADR 0021): short dashes for Law 1, dash-dot for international. */
export const ZONE_DASH = { law1: "4 3", international: "8 3 2 3" } as const;

/**
 * The drawing of the corner handle in user units. `u` is user units per screen pixel and `px` the
 * square's side in screen pixels (22 on the pitch, smaller in the legend swatch). The diagonal runs
 * from the canonical (-d, -d) to (d, d), which is down-right on a horizontal pitch and up-right on a
 * vertical one: the way the pitch grows in both.
 */
export function CornerHandleShape({
  x,
  y,
  u,
  px = CORNER_HANDLE_PX,
}: {
  x: number;
  y: number;
  u: number;
  px?: number;
}) {
  const half = (px / 2) * u;
  const d = half - Math.min(5, px / 4) * u;
  return (
    <g data-glyph="corner-handle">
      <rect
        data-part="handle"
        x={x - half}
        y={y - half}
        width={2 * half}
        height={2 * half}
        rx={2 * u}
        fill="var(--label-bg)"
        stroke="var(--highlight)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <line
        data-part="diagonal"
        x1={x - d}
        y1={y - d}
        x2={x + d}
        y2={y + d}
        stroke="var(--ink)"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** The corner handle at a canonical point (the visible part only; the interaction owns the focus ring and hit area). */
export function CornerHandleGlyph({ at }: { at: { x: number; y: number } }) {
  const { view } = usePitch();
  return <CornerHandleShape x={at.x} y={at.y} u={unitsPerPx(view.pxPerMetre)} />;
}

/** A size outline: a dashed rectangle from the pitch origin corner to (length, width). */
export function SizeBoundShape({ length, width }: { length: number; width: number }) {
  return (
    <g data-glyph="size-bound">
      <rect
        data-part="outline"
        x={0}
        y={0}
        width={length}
        height={width}
        fill="none"
        stroke="var(--pitch-line)"
        strokeWidth={1.5}
        strokeDasharray={BOUND_DASH}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------
// Legend swatches, 32 x 20 px, one unit per pixel.

export function CornerHandleSwatch() {
  return (
    <SwatchFrame>
      <CornerHandleShape x={16} y={10} u={1} px={14} />
    </SwatchFrame>
  );
}

export function SizeBoundSwatch() {
  return (
    <SwatchFrame>
      <g data-glyph="size-bound">
        <rect
          x={4}
          y={4}
          width={24}
          height={12}
          fill="none"
          stroke="var(--pitch-line)"
          strokeWidth={1.5}
          strokeDasharray={BOUND_DASH}
        />
      </g>
    </SwatchFrame>
  );
}

const SWATCH_ZONE = [
  { x: 4, y: 3 },
  { x: 28, y: 3 },
  { x: 28, y: 17 },
  { x: 4, y: 17 },
];

export function ZoneLaw1Swatch() {
  return (
    <SwatchFrame>
      <ZoneShape points={SWATCH_ZONE} dash={ZONE_DASH.law1} kind="law1" />
    </SwatchFrame>
  );
}

export function ZoneInternationalSwatch() {
  return (
    <SwatchFrame>
      <ZoneShape points={SWATCH_ZONE} dash={ZONE_DASH.international} kind="international" />
    </SwatchFrame>
  );
}
