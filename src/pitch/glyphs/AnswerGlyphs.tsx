// The learner's answer notation (06-UI-SPEC "Pitch answer notation", D-46 and D-47, ADR 0014).
//
// One meaning per colour, and shape carries the meaning too, never colour alone:
//   answer-yours  hollow ring (tap: with a centre cross; placed: a solid ring around a disc)
//   answer-key    filled diamond (a point) or a green-edged filled zone
//   gap           1 px straight line, no arrowhead, thinner than every event line
//   callout       numbered balloon with a leader
// Only --answer-yours, --answer-key, --pitch-surface, --label-bg, --label-border and --ink are used
// here: never --accent, a team colour or --highlight. Every pixel size lives in this file and goes
// through unitsPerPx / discDiameter, never in a class name.
import type { CSSProperties } from "react";
import { usePitch } from "../Pitch.tsx";
import type { Pt } from "../view.ts";
import { discDiameter, GLYPH_TEXT_PX, unitsPerPx } from "./glyphSize.ts";
import { SwatchFrame } from "./Swatch.tsx";

/** Diamond width and height in screen pixels (06-UI-SPEC: "a filled diamond 14 px across"). */
export const KEY_DIAMOND_PX = 14;
/** Callout balloon diameter in screen pixels (D-47). */
export const CALLOUT_DIAMETER_PX = 20;
/** The most callouts one screen carries (D-47). */
export const MAX_CALLOUTS = 3;
/** Centre cross of the tap ring: eight pixels across, 1.5 px line. */
const CROSS_SPAN_PX = 8;

export type AnswerYoursVariant = "tap" | "placed" | "unplaced";

function ringRadius(variant: AnswerYoursVariant, pxPerMetre: number, u: number): number {
  const disc = discDiameter(pxPerMetre) / 2;
  // "placed" rings sit outside the learner's disc, at disc radius + 4 px; the others are disc-sized.
  return variant === "placed" ? disc + 4 * u : disc;
}

/** The drawing of "Your answer" in user units. `u` is user units per screen pixel. */
export function AnswerYoursShape({
  x,
  y,
  r,
  u,
  variant,
}: {
  x: number;
  y: number;
  r: number;
  u: number;
  variant: AnswerYoursVariant;
}) {
  const arm = (CROSS_SPAN_PX / 2) * u;
  return (
    <g data-glyph="answer-yours" data-variant={variant}>
      {/* 2 px --pitch-surface halo on each side of the ring, so it reads over lines and discs. */}
      <circle
        data-part="halo"
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke="var(--pitch-surface)"
        strokeWidth={6}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        data-part="ring"
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke="var(--answer-yours)"
        strokeWidth={2}
        strokeDasharray={variant === "unplaced" ? "3 3" : undefined}
        vectorEffect="non-scaling-stroke"
      />
      {variant === "tap" ? (
        <path
          data-part="cross"
          d={`M ${x - arm} ${y} L ${x + arm} ${y} M ${x} ${y - arm} L ${x} ${y + arm}`}
          fill="none"
          stroke="var(--answer-yours)"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </g>
  );
}

/** "Your answer" at a canonical point: the tap ring, the ring around a placed disc, or the dashed
 *  keyboard handle before any answer exists. */
export function AnswerYoursGlyph({
  at,
  variant = "tap",
}: {
  at: Pt;
  variant?: AnswerYoursVariant;
}) {
  const { view } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  return (
    <AnswerYoursShape
      x={at.x}
      y={at.y}
      r={ringRadius(variant, view.pxPerMetre, u)}
      u={u}
      variant={variant}
    />
  );
}

/** The drawing of "The answer" at a point: a filled diamond with a 2 px surface outline. */
export function AnswerKeyShape({
  x,
  y,
  u,
  toleranceM,
}: {
  x: number;
  y: number;
  u: number;
  /** After the reveal: the tolerance that counted, a 1 px dashed circle in metres. */
  toleranceM?: number;
}) {
  const h = (KEY_DIAMOND_PX / 2) * u;
  return (
    <g data-glyph="answer-key" data-kind="point">
      {toleranceM !== undefined ? (
        <circle
          data-part="tolerance"
          cx={x}
          cy={y}
          r={toleranceM}
          fill="none"
          stroke="var(--answer-key)"
          strokeWidth={1}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      <polygon
        data-part="diamond"
        points={`${x},${y - h} ${x + h},${y} ${x},${y + h} ${x - h},${y}`}
        fill="var(--answer-key)"
        stroke="var(--pitch-surface)"
        strokeWidth={2}
        strokeLinejoin="round"
        paintOrder="stroke"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** "The answer" at a canonical point; `toleranceM` adds the dashed tolerance circle (revealed). */
export function AnswerKeyGlyph({
  at,
  kind = "point",
  toleranceM,
}: {
  at: Pt;
  kind?: "point" | "reveal";
  /** Metres. Drawn only for kind "reveal". */
  toleranceM?: number;
}) {
  const { view } = usePitch();
  return (
    <AnswerKeyShape
      x={at.x}
      y={at.y}
      u={unitsPerPx(view.pxPerMetre)}
      toleranceM={kind === "reveal" ? toleranceM : undefined}
    />
  );
}

/** "The answer" as a zone: green fill at 0.25 and a solid 2 px green edge (a plain zone is yellow and
 *  dashed, so the two never read alike). */
export function AnswerKeyZone({ polygon }: { polygon: readonly Pt[] }) {
  return (
    <g data-glyph="answer-key" data-kind="zone">
      <polygon
        data-part="zone"
        points={polygon.map((p) => `${p.x},${p.y}`).join(" ")}
        fill="var(--answer-key)"
        fillOpacity={0.25}
        stroke="var(--answer-key)"
        strokeWidth={2}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** Length of a line in user units, used to draw it in. */
function lineLength(from: Pt, to: Pt): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/**
 * The gap between your answer and its matched answer: 1 px, solid, no arrowhead, thinner than every
 * event line (2 px), so it never reads as a pass, run or carry. It draws in over --duration-draw;
 * the global reduced-motion rule makes that instant. The stroke is 1 px in screen terms via
 * `u`, not vector-effect, because the dash length is measured in user units.
 */
export function GapLineShape({ from, to, u }: { from: Pt; to: Pt; u: number }) {
  const length = lineLength(from, to);
  const style = {
    strokeDasharray: length,
    "--gap-length": length,
  } as CSSProperties;
  return (
    <g data-glyph="gap">
      <line
        data-part="gap-line"
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke="var(--answer-yours)"
        strokeWidth={u}
        strokeLinecap="butt"
        style={style}
        className="animate-[draw-line_var(--duration-draw)_var(--ease-ui)_both]"
      />
    </g>
  );
}

export function GapLine({ from, to }: { from: Pt; to: Pt }) {
  const { view } = usePitch();
  return <GapLineShape from={from} to={to} u={unitsPerPx(view.pxPerMetre)} />;
}

/** The numbered balloon: 20 px, --label-bg fill, 1.5 px --label-border edge, a 1 px leader. */
export function CalloutShape({
  n,
  x,
  y,
  target,
  u,
  textTransform,
}: {
  n: number;
  x: number;
  y: number;
  /** Where the leader points; omitted in the legend swatch. */
  target?: Pt;
  u: number;
  textTransform?: string;
}) {
  return (
    <g data-glyph="callout" data-callout={n}>
      {target ? (
        <line
          data-part="leader"
          x1={x}
          y1={y}
          x2={target.x}
          y2={target.y}
          stroke="var(--label-border)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      <circle
        data-part="balloon"
        cx={x}
        cy={y}
        r={(CALLOUT_DIAMETER_PX / 2) * u}
        fill="var(--label-bg)"
        stroke="var(--label-border)"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={x}
        y={y}
        transform={textTransform}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={GLYPH_TEXT_PX * u}
        fontWeight={600}
        fill="var(--ink)"
        style={{ fontFamily: "var(--font-mono)", userSelect: "none" }}
      >
        {n}
      </text>
    </g>
  );
}

/** A numbered callout at a canonical centre, leader to its target. */
export function CalloutGlyph({ n, at, target }: { n: number; at: Pt; target: Pt }) {
  const { view, upright } = usePitch();
  return (
    <CalloutShape
      n={n}
      x={at.x}
      y={at.y}
      target={target}
      u={unitsPerPx(view.pxPerMetre)}
      textTransform={upright(at.x, at.y)}
    />
  );
}

export interface CalloutItem {
  /** 1, 2 or 3: the number on the balloon. */
  n: number;
  /** The whole line, for example "Number 1: about 3 m from the spot." (passed in, never built here). */
  text: string;
}

/**
 * The text twin of the balloons: one `<li>` per callout, always under the visual at every width, so
 * the numbers never depend on seeing the pitch (D-47). The browser draws the number marker.
 */
export function CalloutList({ items }: { items: readonly CalloutItem[] }) {
  return (
    <ol data-callouts className="mt-2 list-inside list-decimal text-label text-ink">
      {items.map((item) => (
        <li key={item.n} value={item.n} data-callout-item={item.n}>
          {item.text}
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------------------------------
// Legend swatches, 32 x 20 px, one unit per pixel.

export function AnswerYoursSwatch() {
  return (
    <SwatchFrame>
      <AnswerYoursShape x={16} y={10} r={8} u={1} variant="tap" />
    </SwatchFrame>
  );
}

export function AnswerKeySwatch() {
  return (
    <SwatchFrame>
      <AnswerKeyShape x={16} y={10} u={1} />
    </SwatchFrame>
  );
}

export function GapSwatch() {
  return (
    <SwatchFrame>
      <g data-glyph="gap">
        <line
          x1={4}
          y1={10}
          x2={28}
          y2={10}
          stroke="var(--answer-yours)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </SwatchFrame>
  );
}

export function CalloutSwatch() {
  return (
    <SwatchFrame>
      <CalloutShape n={1} x={16} y={10} u={1} />
    </SwatchFrame>
  );
}
