// The answer notation vocabulary (ADR 0014). These four glyphs come from an interaction's answer
// state, not from scene data, so they have their own registry beside the scene one
// (`registry.ts`): the scene registry is derived from scene data and its tests require the
// glyph-sheet scene to contain every id. The legend takes both lists. The words change only
// through a decision record. The order of ANSWER_GLYPHS is the legend order.
import type { ComponentType } from "react";
import { AnswerKeySwatch, AnswerYoursSwatch, CalloutSwatch, GapSwatch } from "./AnswerGlyphs.tsx";

export type AnswerGlyphId = "answer-yours" | "answer-key" | "gap" | "callout";

export interface AnswerGlyphEntry {
  id: AnswerGlyphId;
  /** Legend label. */
  label: string;
  /** Legend description. */
  description: string;
  /** Draws the glyph in a 32 x 20 px legend swatch. */
  sample: ComponentType<{ text?: string | null }>;
}

export const ANSWER_GLYPHS: readonly AnswerGlyphEntry[] = [
  {
    id: "answer-yours",
    label: "Your answer",
    description: "Ring: the spot you tapped, or the players you placed.",
    sample: AnswerYoursSwatch,
  },
  {
    id: "answer-key",
    label: "The answer",
    description: "Green diamond or green-edged zone: the correct spot.",
    sample: AnswerKeySwatch,
  },
  {
    id: "gap",
    label: "Gap to the answer",
    description: "Thin straight line from your answer to the correct one.",
    sample: GapSwatch,
  },
  {
    id: "callout",
    label: "Callout",
    description: "Numbered balloon; the same number is in the list below.",
    sample: CalloutSwatch,
  },
];

/** Answer glyph ids in legend order. */
export const ANSWER_GLYPH_IDS: readonly AnswerGlyphId[] = ANSWER_GLYPHS.map((g) => g.id);

/** Looks an id up. An id that is not registered is an error, never a silent draw. */
export function answerGlyph(id: string): AnswerGlyphEntry {
  const entry = ANSWER_GLYPHS.find((g) => g.id === id);
  if (!entry)
    throw new Error(`unknown answer glyph id "${id}"; add it to the answer registry first`);
  return entry;
}

/** The registry entries for the ids given, in legend order (the order of the registry, not the input). */
export function answerGlyphsFor(ids: readonly AnswerGlyphId[]): readonly AnswerGlyphEntry[] {
  return ANSWER_GLYPHS.filter((g) => ids.includes(g.id));
}
