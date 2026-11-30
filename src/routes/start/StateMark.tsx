// The four marks of the starting-point map (07-UI-SPEC "Placement map" 3, D-20), 16 px. The shape
// carries the meaning, never the colour alone: a filled disc is known, a half disc is shaky, a ring
// is new, a dotted ring is not checked. Known, shaky and new use --data-seq-4 (the palette gate holds it
// at 3:1 or more on the page in both themes) and not checked uses --ink-muted; no
// danger or accent colour ever marks a state. The mark is decorative: its word sits beside it.
import type { ConceptState } from "../../placement/classify.ts";

const SIZE = 16;
const C = SIZE / 2;
const R = 6;

export function StateMark({ state }: { state: ConceptState }) {
  return (
    <svg
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden="true"
      focusable="false"
      data-state-mark={state}
      className="shrink-0"
    >
      {state === "known" ? <circle cx={C} cy={C} r={R + 1} fill="var(--data-seq-4)" /> : null}
      {state === "shaky" ? (
        <>
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--data-seq-4)" strokeWidth={2} />
          <path d={`M ${C} ${C - R} A ${R} ${R} 0 0 0 ${C} ${C + R} Z`} fill="var(--data-seq-4)" />
        </>
      ) : null}
      {state === "new" ? (
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--data-seq-4)" strokeWidth={2.5} />
      ) : null}
      {state === "not-checked" ? (
        <circle
          cx={C}
          cy={C}
          r={R}
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth={2}
          strokeDasharray="1.5 3"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}
