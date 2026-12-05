// `<Beat t="…" label="…">` inside one `<Step>` of a case-study lesson (08.1-14, ADR 0039): one
// text step of the story, one figure state of the step's authored scene. The Beat registers its
// time with the step's case-study clock and renders a quiet "Show this on the pitch" button that
// sets the same state — nothing depends on scrolling (STYLE.md §5). Thin by contract: no motion
// import, no scroll listener (the lazy BeatScrub owns those), so the lesson-route budget holds.
import { type ReactNode, useEffect } from "react";
import { Button } from "../../ui/Button.tsx";
import { useCaseStudy } from "./caseStudy.ts";

export const SHOW_ON_PITCH = "Show this on the pitch";

export interface BeatProps {
  /** The scene time of this beat's figure state, seconds, a plain non-negative number. */
  t?: string;
  /** The short Label above the block, at most 40 characters. */
  label?: string;
  children?: ReactNode;
}

export function Beat({ t, label, children }: BeatProps) {
  const cs = useCaseStudy();
  const time = typeof t === "string" ? Number(t) : Number.NaN;
  useEffect(() => {
    if (!cs || !Number.isFinite(time)) return;
    return cs.registerBeat(time);
  }, [cs, time]);
  return (
    <div data-beat={Number.isFinite(time) ? time : undefined} className="flex flex-col gap-2">
      {label ? <p className="font-semibold text-label text-ink-muted">{label}</p> : null}
      {children}
      {cs && Number.isFinite(time) ? (
        <div>
          <Button variant="quiet" onClick={() => cs.clock.set(time)}>
            {SHOW_ON_PITCH}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
