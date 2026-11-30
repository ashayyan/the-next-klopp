// The only importer of `virtual:tnk-start`: the placement questions, the PFSA list, the concept words
// and the registry slice of the Start Here chips. Imported by the lazy /start chunks only, so the
// shell chunk grows by no placement string (07-RESEARCH Pitfall 8). A build that leaves placement out
// (a draft file in the study or Vercel build) has no parts, and the routes say "coming next".
import {
  concepts,
  meetIn,
  pfsa,
  placement,
  type StartConcept,
  type StartPart,
  sources,
} from "virtual:tnk-start";
import type { ClaimScope } from "../content/mdx/claimContext.ts";
import { DEFAULT_CLAIM_SCOPE } from "../content/mdx/claimContext.ts";

export type { StartConcept, StartPart };
export type PlacementItem = StartPart["items"][number];

/** The four parts in the order the learner meets them; empty when this build has no placement. */
export const PARTS: readonly StartPart[] = placement?.parts ?? [];

/** True when this build carries the placement questions. */
export const HAS_PLACEMENT = PARTS.length > 0;

/**
 * The PFSA course names of the build, or null when the build leaves the PFSA list out: its own file
 * and status (ADR 0020), so the question hides while the list is a draft, even with placement shipped.
 */
export const PFSA = pfsa;

/** Every item of every part, in order. */
export const ITEMS: readonly PlacementItem[] = PARTS.flatMap((part) => part.items);

/** The 1-based number of a part, from its place in the file. */
export function partNumber(partId: string): number {
  return PARTS.findIndex((part) => part.id === partId) + 1;
}

/** The part with this id, or undefined for an id the build does not know (T-07-10). */
export function partById(id: string | undefined): StartPart | undefined {
  return PARTS.find((part) => part.id === id);
}

/** The concept record of an id, or undefined for an id the build does not know (T-07-50). */
export function conceptOf(id: string): StartConcept | undefined {
  return Object.hasOwn(concepts, id) ? concepts[id] : undefined;
}

/** "You'll meet this in: …": the lesson that teaches the concept, else its track. */
export function meetInOf(conceptId: string): string {
  if (Object.hasOwn(meetIn, conceptId)) return meetIn[conceptId] ?? "its track";
  return conceptOf(conceptId)?.trackTitle ?? "its track";
}

/**
 * The claim scope of a Start Here page: the chips number `citations` in order and look their
 * sources up in this module's slice, so a chip works outside a lesson (Pitfall 8).
 */
export function startScope(citations: readonly string[]): ClaimScope {
  return {
    ...DEFAULT_CLAIM_SCOPE,
    citations,
    source: (id) => (Object.hasOwn(sources, id) ? sources[id] : undefined),
  };
}
