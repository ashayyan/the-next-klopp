// The popover of one concept on the map (07-UI-SPEC "Placement map" 5, D-21): why the concept has its
// state (one line per answered item), and the learner's two ways to correct it, "I know this" and
// "Teach me", with "Use my answers instead" once one is set. It is a Popover (raised, 288 px, at most
// calc(100vw - 32px)) that opens below its row or flips above it, so it never covers the row. A sure
// mistake adds one calm line and no colour. Escape closes it and focus returns to the row.
import type { ReactElement } from "react";
import type { StartConcept } from "../../placement/content.ts";
import { I_KNOW_THIS, MISCONCEPTION_LINE, TEACH_ME, USE_MY_ANSWERS } from "../../placement/copy.ts";
import { Button } from "../../ui/Button.tsx";
import { LINK_CLASS } from "../../ui/Link.tsx";
import { Popover } from "../../ui/Popover.tsx";

export interface ConceptPopoverProps {
  concept: StartConcept;
  /** The row button that opens the popover. */
  trigger: ReactElement<Record<string, unknown>>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** One line per answered item ("You chose “…” (I’m sure)."). */
  lines: readonly string[];
  /** Any answer was a sure mistake. */
  misconception: boolean;
  overridden: boolean;
  onKnow: () => void;
  onTeach: () => void;
  onClear: () => void;
}

export function ConceptPopover({
  concept,
  trigger,
  open,
  onOpenChange,
  lines,
  misconception,
  overridden,
  onKnow,
  onTeach,
  onClear,
}: ConceptPopoverProps) {
  return (
    <Popover
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      title={concept.title}
      titleClassName="break-words font-display text-heading [font-stretch:var(--font-display-stretch)]"
      className="w-72"
    >
      <div data-concept-popover={concept.id} className="flex flex-col gap-3">
        <p className="text-body">{concept.summary}</p>
        {lines.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-label">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        {misconception ? <p className="text-label">{MISCONCEPTION_LINE}</p> : null}
        <div className="flex flex-col gap-2">
          <Button variant="quiet" data-set-known="" onClick={onKnow}>
            {I_KNOW_THIS}
          </Button>
          <Button variant="quiet" data-set-new="" onClick={onTeach}>
            {TEACH_ME}
          </Button>
          {overridden ? (
            <button
              type="button"
              data-clear-override=""
              onClick={onClear}
              className={`inline-flex min-h-11 cursor-pointer items-center self-start bg-transparent p-0 text-label ${LINK_CLASS}`}
            >
              {USE_MY_ANSWERS}
            </button>
          ) : null}
        </div>
      </div>
    </Popover>
  );
}
