// The feedback panel after a placement answer (D-19): line 1 an icon and words, line 2 the answer in
// one line, line 3 where the learner will meet it. The panel takes focus and a polite live region
// speaks the same lines. No danger colour, no red and no shake mark a miss, a confident miss
// included: the words and the shape carry it ("Common mix-up" is a way to learn, not an alarm).
import type { Ref } from "react";
import type { Cell } from "../../placement/classify.ts";
import { feedbackHeading, meetLine } from "../../placement/copy.ts";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import { Surface } from "../../ui/Surface.tsx";

export interface PlacementFeedbackProps {
  cell: Cell;
  /** The answer in one line (the item's explanation). */
  answer: string;
  /** The pitch gap in words, for a pitch item that was placed. */
  gap?: string | null;
  /** The lesson or track the concept leads to. */
  meetIn: string;
  panelRef: Ref<HTMLDivElement>;
}

export function PlacementFeedback({
  cell,
  answer,
  gap = null,
  meetIn,
  panelRef,
}: PlacementFeedbackProps) {
  const heading = feedbackHeading(cell);
  const meet = meetLine(meetIn);
  return (
    <div ref={panelRef} tabIndex={-1} data-placement-feedback={cell} className="focus:outline-none">
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-6 py-4">
        <p data-feedback-line="1" className="flex items-center gap-2 font-semibold text-body">
          {heading.icon === "check" ? <CheckIcon className="size-4 shrink-0" /> : null}
          {heading.icon === "cross" ? <CrossIcon className="size-4 shrink-0" /> : null}
          <span>{heading.text}</span>
        </p>
        <p data-feedback-line="2" className="max-w-prose text-body">
          {gap ? `${gap} ${answer}` : answer}
        </p>
        <p data-feedback-line="3" className="text-ink-muted text-label">
          {meet}
        </p>
      </Surface>
      <p data-interaction-readout="" role="status" aria-live="polite" className="sr-only">
        {`${heading.text} ${gap ? `${gap} ` : ""}${answer} ${meet}`}
      </p>
    </div>
  );
}
