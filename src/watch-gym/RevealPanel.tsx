// The Watch Gym reveal (08-08, 08-11, UI-SPEC "Watch Gym player" item 6, E12, D-32): a Surface panel
// that takes focus after "Check answer" or "Show the answer". Line 1 is icon plus words ("Correct",
// or "Common mix-up — here is the answer"; "Here is the answer." with no icon after "Show the
// answer"), line 2 the gap in whole metres for a missed tap ("About {d} m from the spot.") or the
// answer named for a zone or a player, then the reveal text and its source chips. Never a red alarm:
// no danger colour, no shake, no score. The words come from answers.ts (pure).
import type { Ref } from "react";
import type { SourceSummary } from "../content/lessons.ts";
import { ClaimScopeContext, DEFAULT_CLAIM_SCOPE } from "../content/mdx/claimContext.ts";
import { SourceChip } from "../content/mdx/SourceChip.tsx";
import { CheckIcon, CrossIcon } from "../ui/icons/index.tsx";
import { Surface } from "../ui/Surface.tsx";
import type { RevealCopy } from "./answers.ts";

export {
  gapLine,
  REVEAL_CORRECT,
  REVEAL_MISS,
  REVEAL_SHOWN,
  revealCopy,
} from "./answers.ts";

/** The first two lines of the reveal, the words the polite region speaks. */
export function revealLines(copy: RevealCopy): string[] {
  return copy.detail ? [copy.verdictText, copy.detail] : [copy.verdictText];
}

export interface RevealPanelProps {
  copy: RevealCopy;
  revealText: string;
  /** Registry ids the question cites, in order. */
  sourceIds: readonly string[];
  /** The registry entries of the mission, keyed by the id as cited. */
  sources: Readonly<Record<string, SourceSummary>>;
  panelRef: Ref<HTMLDivElement>;
}

export function RevealPanel({ copy, revealText, sourceIds, sources, panelRef }: RevealPanelProps) {
  const cited = sourceIds.filter((id) => Object.hasOwn(sources, id));
  const scope = {
    ...DEFAULT_CLAIM_SCOPE,
    citations: cited,
    source: (id: string) => (Object.hasOwn(sources, id) ? sources[id] : undefined),
  };
  const Icon = copy.verdict === "correct" ? CheckIcon : copy.verdict === "miss" ? CrossIcon : null;
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-label="The answer"
      data-reveal={copy.verdict}
      className="focus:outline-none"
    >
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-4 py-4 md:px-6">
        <p data-reveal-verdict="" className="flex items-center gap-2 font-semibold text-body">
          {Icon ? <Icon className="size-4 shrink-0" /> : null}
          <span>{copy.verdictText}</span>
        </p>
        {copy.detail ? (
          <p
            data-reveal-detail=""
            data-reveal-gap={copy.gap ? "" : undefined}
            className="text-body"
          >
            {copy.detail}
          </p>
        ) : null}
        <p className="max-w-prose text-body">
          {revealText}
          <ClaimScopeContext.Provider value={scope}>
            {cited.map((id) => (
              <SourceChip key={id} cite={id} />
            ))}
          </ClaimScopeContext.Provider>
        </p>
      </Surface>
    </section>
  );
}
