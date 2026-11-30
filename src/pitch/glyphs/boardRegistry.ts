// The board notation vocabulary (ADR 0023). The start ghost comes from the tactics board's drag
// state, not from scene data, so it has its own registry beside the scene, answer, size and law
// ones. The legend takes every list. The words change only through a decision record. The order of
// BOARD_GLYPHS is the legend order.
import type { ComponentType } from "react";
import { StartGhostSwatch } from "./BoardGlyphs.tsx";

export type BoardGlyphId = "start-ghost";

export interface BoardGlyphEntry {
  id: BoardGlyphId;
  /** Legend label. */
  label: string;
  /** Legend description. */
  description: string;
  /** Draws the glyph in a 32 x 20 px legend swatch. */
  sample: ComponentType<{ text?: string | null }>;
}

export const BOARD_GLYPHS: readonly BoardGlyphEntry[] = [
  {
    id: "start-ghost",
    label: "Start spot",
    description: "Dashed ring: where the player you are dragging started.",
    sample: StartGhostSwatch,
  },
];

/** Board glyph ids in legend order. */
export const BOARD_GLYPH_IDS: readonly BoardGlyphId[] = BOARD_GLYPHS.map((g) => g.id);

/** Looks an id up. An id that is not registered is an error, never a silent draw. */
export function boardGlyph(id: string): BoardGlyphEntry {
  const entry = BOARD_GLYPHS.find((g) => g.id === id);
  if (!entry) throw new Error(`unknown board glyph id "${id}"; add it to the board registry first`);
  return entry;
}

/** The registry entries for the ids given, in legend order (the order of the registry, not the input). */
export function boardGlyphsFor(ids: readonly BoardGlyphId[]): readonly BoardGlyphEntry[] {
  return BOARD_GLYPHS.filter((g) => ids.includes(g.id));
}
