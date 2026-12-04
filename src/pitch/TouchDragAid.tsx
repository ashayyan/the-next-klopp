// The touch drag aid (PH-03; STYLE.md §6 "Touch behaviour", STYLE.md §7 "Mono micro-labels are
// coordinates", DESIGN.md §4 "Placement rules"): while a finger drags a disc, the disc rides
// TOUCH_LIFT_PX above the finger (useDraggableEntity) and this draws a crosshair through its
// centre across the whole stage, so the thumb never hides where it will land, plus one mono read-out
// of the position. The read-out is not on the pitch (it cannot collide with a disc or a callout): it
// is a chip fixed at the top of the screen, clear of the thumb, for the length of the drag only.
// Both are decorative: the interaction's own live region announces the result in words.
import { createPortal } from "react-dom";
import { usePitch } from "./Pitch.tsx";
import type { Pt } from "./view.ts";

/** The read-out text: an optional name, then x and y to 0.1 m (STYLE.md §7 "STONES 52.5, 30.0"). */
export function touchReadout(p: Pt, label?: string): string {
  const where = `${p.x.toFixed(1)}, ${p.y.toFixed(1)}`;
  return label ? `${label.toUpperCase()} ${where}` : `X, Y ${where}`;
}

/** The read-out a drag shows: the exact override when a law demo supplies one, else coordinates. */
export function touchAidText(p: Pt, label?: string, text?: string): string {
  return text ?? touchReadout(p, label);
}

export interface TouchDragAidProps extends Pt {
  /** The dragged thing's short name for the read-out ("STONES"), if it has one. */
  label?: string;
  /** Exact read-out text for a law demo ("ATTACKER +1.3 M"), in the same mono-capitals look. */
  text?: string;
}

export function TouchDragAid({ x, y, label, text }: TouchDragAidProps) {
  const { length, width, runoff } = usePitch();
  const line = {
    stroke: "var(--ink)",
    strokeWidth: 1,
    strokeDasharray: "4 4",
    vectorEffect: "non-scaling-stroke",
  } as const;
  return (
    <>
      <g data-touch-aid pointerEvents="none">
        <line x1={-runoff} y1={y} x2={length + runoff} y2={y} {...line} />
        <line x1={x} y1={-runoff} x2={x} y2={width + runoff} {...line} />
      </g>
      {typeof document === "undefined"
        ? null
        : createPortal(
            <div
              data-touch-readout
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+var(--space-sm))] z-30 flex justify-center"
            >
              <span className="rounded-sm border border-[color:var(--label-border)] bg-[var(--label-bg)] px-2 py-1 font-mono text-ink text-label tabular-nums tracking-[0.08em]">
                {touchAidText({ x, y }, label, text)}
              </span>
            </div>,
            document.body,
          )}
    </>
  );
}
