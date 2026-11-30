// The Watch Gym reveal (08-08, UI-SPEC "Watch Gym player" item 6, E12, D-32): a Surface panel that
// takes focus after "Check answer". Line 1 is icon plus words ("Correct", or "Common mix-up — here is
// the answer"), line 2 the gap in whole metres ("About {d} m from the spot.", left out when correct),
// then the reveal text and its source chips. Never a red alarm: no danger colour, no shake, no score.
import type { Ref } from "react";
import type { SourceSummary } from "../content/lessons.ts";
import { ClaimScopeContext, DEFAULT_CLAIM_SCOPE } from "../content/mdx/claimContext.ts";
import { SourceChip } from "../content/mdx/SourceChip.tsx";
import { CheckIcon, CrossIcon } from "../ui/icons/index.tsx";
import { Surface } from "../ui/Surface.tsx";

export const REVEAL_CORRECT = "Correct";
export const REVEAL_MISS = "Common mix-up — here is the answer";

/**
 * "About {d} m from the spot." in whole metres. A miss that rounds to the tolerance or less is shown
 * rounded up, so a graded miss never reads as a distance inside the tolerance (tap-pitch WR-B06).
 */
export function gapLine(errorM: number, toleranceM: number): string {
  let d = Math.round(errorM);
  if (d <= toleranceM) d = Math.ceil(errorM);
  if (d <= toleranceM) d = Math.floor(toleranceM) + 1;
  return `About ${d} m from the spot.`;
}

/** The first two lines of the reveal, the words the polite region speaks. */
export function revealLines(correct: boolean, errorM: number, toleranceM: number): string[] {
  return correct ? [REVEAL_CORRECT] : [REVEAL_MISS, gapLine(errorM, toleranceM)];
}

export interface RevealPanelProps {
  correct: boolean;
  errorM: number;
  toleranceM: number;
  revealText: string;
  /** Registry ids the question cites, in order. */
  sourceIds: readonly string[];
  /** The registry entries of the mission, keyed by the id as cited. */
  sources: Readonly<Record<string, SourceSummary>>;
  panelRef: Ref<HTMLDivElement>;
}

export function RevealPanel({
  correct,
  errorM,
  toleranceM,
  revealText,
  sourceIds,
  sources,
  panelRef,
}: RevealPanelProps) {
  const cited = sourceIds.filter((id) => Object.hasOwn(sources, id));
  const scope = {
    ...DEFAULT_CLAIM_SCOPE,
    citations: cited,
    source: (id: string) => (Object.hasOwn(sources, id) ? sources[id] : undefined),
  };
  const Icon = correct ? CheckIcon : CrossIcon;
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-label="The answer"
      data-reveal={correct ? "correct" : "miss"}
      className="focus:outline-none"
    >
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-4 py-4 md:px-6">
        <p data-reveal-verdict="" className="flex items-center gap-2 font-semibold text-body">
          <Icon className="size-4 shrink-0" />
          <span>{correct ? REVEAL_CORRECT : REVEAL_MISS}</span>
        </p>
        {correct ? null : (
          <p data-reveal-gap="" className="text-body">
            {gapLine(errorM, toleranceM)}
          </p>
        )}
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
