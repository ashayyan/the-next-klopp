// The Inkworks layer of a visual (ADR 0012, ADR 0021): an ink line drawn over the live target, the
// part of the drawing that the visual's one driver value moves. It is drawn in over
// `--duration-draw` each time the driver crosses an honest phase boundary (`phase`: a Law 1
// threshold, a Lesson Loop stage, the selected role), and holds still in between. Under reduced
// motion the global rule makes the draw instant, so the line is simply there.
//
// The floodlit look, not the Inkworks paper: a 2 px `--ink` line over a `--label-bg` halo, so it
// reads on the pitch surface and on the page in both themes. No colour carries a meaning here: it
// is emphasis on a part that already has its own name and legend entry, so it adds no legend word.
// Pure SVG with no state; loaded only by the visuals that draw it (its own lazy chunk).
import type { CSSProperties } from "react";

export interface InkTraceProps {
  /** The live target's outline, in the user units of the SVG it is drawn in. */
  d: string;
  /** The driver's current phase; a new value draws the line in again. */
  phase: string;
  /** User units per screen pixel (1 in a plain SVG), so the line is 2 px on any scale. */
  u?: number;
}

// `pathLength` 1 makes the dash the whole outline, so one keyframe draws any shape. The stroke width
// goes through `u`, not vector-effect, because the dash is measured in user units (as the gap line).
const DRAW = {
  strokeDasharray: 1,
  "--gap-length": 1,
} as CSSProperties;
const ANIMATE = "animate-[draw-line_var(--duration-draw)_var(--ease-ui)_both]";

export function InkTrace({ d, phase, u = 1 }: InkTraceProps) {
  return (
    <g
      key={phase}
      data-ink-trace={phase}
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={d}
        pathLength={1}
        stroke="var(--label-bg)"
        strokeWidth={5 * u}
        style={DRAW}
        className={ANIMATE}
      />
      <path
        d={d}
        pathLength={1}
        stroke="var(--ink)"
        strokeWidth={2 * u}
        style={DRAW}
        className={ANIMATE}
      />
    </g>
  );
}

/** A closed rectangle outline from (x, y), for `d`. */
export function rectPath(x: number, y: number, w: number, h: number): string {
  return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
}

/** A closed circle outline around (cx, cy), for `d`. */
export function circlePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

export default InkTrace;
