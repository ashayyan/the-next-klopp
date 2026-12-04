// The board notation (ADR 0023): one glyph that comes from the tactics board's drag state, not from
// scene data, so it has its own registry (`boardRegistry.ts`).
//
//   start-ghost   a ring the size of a player disc, 1.5 px dashed --ink-muted, no fill, drawn where a
//                 dragged player started. It is a ring, not a disc, so it never reads as a player.
//
// Only --ink-muted is used. The ring's size goes through `discDiameter`, the same clamp as a player
// disc, never a class name.
import { usePitch } from "../Pitch.tsx";
import { discDiameter } from "./glyphSize.ts";
import { SwatchFrame } from "./Swatch.tsx";

/** The ring's dashes: 3 px dash, 3 px gap, 1.5 px line. */
export const START_GHOST_DASH = "3 3";

/** The ring in user units: centre (x, y) and radius r in metres. */
export function StartGhostShape({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g data-glyph="start-ghost">
      <circle
        data-part="start-ring"
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke="var(--ink-muted)"
        strokeWidth={1.5}
        strokeDasharray={START_GHOST_DASH}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** The start spot of a dragged player, at a canonical point; disc-sized like a player. */
export function StartGhostGlyph({ at }: { at: { x: number; y: number } }) {
  const { view } = usePitch();
  return <StartGhostShape x={at.x} y={at.y} r={discDiameter(view.pxPerMetre) / 2} />;
}

// ---------------------------------------------------------------------------------------------
// Legend swatch, 32 x 20 px, one unit per pixel.

export function StartGhostSwatch() {
  return (
    <SwatchFrame>
      <StartGhostShape x={16} y={10} r={8} />
    </SwatchFrame>
  );
}
