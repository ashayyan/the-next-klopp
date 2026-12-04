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
//   dimension      a measurement (ADR 0023): a 1 px --ink-muted line with 6 px end ticks and a chip that holds
//                  the value. The value is passed in as text and never computed here.
//
// Only --label-bg, --highlight, --ink, --ink-muted and --pitch-line are used here. The handle uses the highlight
// colour as its edge only: a `pitch-size` screen draws no highlight ring and no answer-yours ring.
// Every pixel size lives in this file and goes through `unitsPerPx`, never in a class name.
import { usePitch } from "../Pitch.tsx";
import { canonicalToScreen, type Orientation, screenToCanonical } from "../view.ts";
import { unitsPerPx } from "./glyphSize.ts";
import { Chip, ZoneShape } from "./MarkGlyphs.tsx";
import { chipSizePx, placeChip } from "./placement.ts";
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

/** The end ticks of a dimension line, in screen pixels (08-UI-SPEC: "6 px end ticks"). */
export const DIMENSION_TICK_PX = 6;

/**
 * The drawing of a dimension in user units: a 1 px --ink-muted line from `from` to `to`, a tick of
 * 6 screen pixels across each end (perpendicular to the line), and the value chip centred on
 * (`chip.x`, `chip.y`). `u` is user units per screen pixel.
 */
export function DimensionShape({
  from,
  to,
  value,
  chip,
  u,
  orientation,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  value: string;
  chip: { x: number; y: number };
  u: number;
  orientation: Orientation;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  // A zero-length measurement still draws its ticks, across the x axis.
  const nx = len === 0 ? 0 : -dy / len;
  const ny = len === 0 ? 1 : dx / len;
  const half = (DIMENSION_TICK_PX / 2) * u;
  const stroke = {
    stroke: "var(--ink-muted)",
    strokeWidth: 1,
    vectorEffect: "non-scaling-stroke",
  } as const;
  return (
    <g data-glyph="dimension">
      <line data-part="dimension-line" x1={from.x} y1={from.y} x2={to.x} y2={to.y} {...stroke} />
      {[from, to].map((end, i) => (
        <line
          key={i === 0 ? "from" : "to"}
          data-part="dimension-tick"
          x1={end.x - nx * half}
          y1={end.y - ny * half}
          x2={end.x + nx * half}
          y2={end.y + ny * half}
          {...stroke}
        />
      ))}
      <Chip
        x={chip.x}
        y={chip.y}
        text={value}
        u={u}
        orientation={orientation}
        anchor="centre"
        part="dimension-value"
      />
    </g>
  );
}

/**
 * A measurement between two canonical points with its value in a chip at the middle of the line
 * (kept inside the pitch by the chip placement rule). `value` is text: the Law's own figure,
 * for example "9.15 m"; this glyph never computes or rounds it. `chipAt` moves the chip's preferred
 * spot off the middle of the line, where another mark would sit under it (08-09).
 */
export function DimensionGlyph({
  from,
  to,
  value,
  chipAt,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  value: string;
  chipAt?: { x: number; y: number };
}) {
  const { view, orientation } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const mid = canonicalToScreen(view, chipAt ?? { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  const centre = placeChip({ anchor: mid, ...chipSizePx(value), view });
  const chip = screenToCanonical(view, centre.x, centre.y);
  return (
    <DimensionShape from={from} to={to} value={value} chip={chip} u={u} orientation={orientation} />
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

export function DimensionSwatch() {
  return (
    <SwatchFrame>
      <DimensionShape
        from={{ x: 3, y: 10 }}
        to={{ x: 29, y: 10 }}
        value="m"
        chip={{ x: 16, y: 10 }}
        u={1}
        orientation="horizontal"
      />
    </SwatchFrame>
  );
}
