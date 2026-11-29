// One concept row of a map lane (07-UI-SPEC "Placement map" 4): the 16 px state mark, the title, and
// the state word at the row end, with " (you set this)" when the learner set it. The whole row is one
// 44 px button that opens the concept popover. The state is a word and a shape; no number is shown.
import { useState } from "react";
import type { ConceptState } from "../../placement/classify.ts";
import type { StartConcept } from "../../placement/content.ts";
import { OVERRIDE_NOTE, STATE_WORD } from "../../placement/copy.ts";
import { ConceptPopover } from "./ConceptPopover.tsx";
import { StateMark } from "./StateMark.tsx";

export interface ConceptRowProps {
  concept: StartConcept;
  state: ConceptState;
  overridden: boolean;
  misconception: boolean;
  lines: readonly string[];
  /** Save "I know this" (known), "Teach me" (new) or "Use my answers instead" (null). */
  onChange: (concept: StartConcept, next: "known" | "new" | null) => void;
}

export function ConceptRow({
  concept,
  state,
  overridden,
  misconception,
  lines,
  onChange,
}: ConceptRowProps) {
  const [open, setOpen] = useState(false);
  const choose = (next: "known" | "new" | null) => {
    setOpen(false);
    onChange(concept, next);
  };
  return (
    <li data-concept={concept.id} data-state={state} className="list-none">
      <ConceptPopover
        concept={concept}
        open={open}
        onOpenChange={setOpen}
        lines={lines}
        misconception={misconception}
        overridden={overridden}
        onKnow={() => choose("known")}
        onTeach={() => choose("new")}
        onClear={() => choose(null)}
        trigger={
          <button
            type="button"
            data-concept-row=""
            aria-haspopup="dialog"
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md bg-transparent px-2 text-left text-ink outline-offset-2 hov:bg-surface-panel fv:outline-2 fv:outline-focus-ring"
          >
            <StateMark state={state} />
            <span className="min-w-0 flex-1 break-words text-body">{concept.title}</span>
            <span className="max-w-2/5 shrink-0 break-words text-right font-semibold text-label">
              {STATE_WORD[state]}
              {overridden ? (
                <span className="font-normal text-ink-muted"> {OVERRIDE_NOTE}</span>
              ) : null}
            </span>
          </button>
        }
      />
    </li>
  );
}
