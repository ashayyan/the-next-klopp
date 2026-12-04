// The pitch-size vocabulary (ADR 0016, zones split by ADR 0021). These glyphs come from the `pitch-size` interaction's
// state, not from scene data, so they have their own registry beside the scene one (`registry.ts`)
// and the answer one (`answerRegistry.ts`): the scene registry is derived from scene data and its
// tests require the glyph-sheet scene to contain every id. The legend takes all three lists. The
// words change only through a decision record. The order of SIZE_GLYPHS is the legend order.
import type { ComponentType } from "react";
import {
  CornerHandleSwatch,
  DimensionSwatch,
  SizeBoundSwatch,
  ZoneInternationalSwatch,
  ZoneLaw1Swatch,
} from "./SizeGlyphs.tsx";

export type SizeGlyphId =
  | "corner-handle"
  | "zone-law1"
  | "zone-international"
  | "size-bound"
  | "dimension";

export interface SizeGlyphEntry {
  id: SizeGlyphId;
  /** Legend label. */
  label: string;
  /** Legend description. */
  description: string;
  /** Draws the glyph in a 32 x 20 px legend swatch. */
  sample: ComponentType<{ text?: string | null }>;
}

export const SIZE_GLYPHS: readonly SizeGlyphEntry[] = [
  {
    id: "corner-handle",
    label: "Pitch corner (drag it)",
    description: "Square handle: drag it, or use the arrow keys, to change the pitch size.",
    sample: CornerHandleSwatch,
  },
  {
    id: "zone-law1",
    label: "Law 1 zone",
    description: "Shaded, short dashed edge: the corner can sit anywhere here under Law 1.",
    sample: ZoneLaw1Swatch,
  },
  {
    id: "zone-international",
    label: "International zone",
    description: "Shaded, dash-dot edge: the smaller range for international matches.",
    sample: ZoneInternationalSwatch,
  },
  {
    id: "size-bound",
    label: "Law 1 limit",
    description: "Dashed outline: the smallest or largest size a rule allows.",
    sample: SizeBoundSwatch,
  },
  {
    id: "dimension",
    label: "Measurement",
    description: "Thin line with end ticks: the distance a Law 1 figure measures.",
    sample: DimensionSwatch,
  },
];

/** Size glyph ids in legend order. */
export const SIZE_GLYPH_IDS: readonly SizeGlyphId[] = SIZE_GLYPHS.map((g) => g.id);

/** Looks an id up. An id that is not registered is an error, never a silent draw. */
export function sizeGlyph(id: string): SizeGlyphEntry {
  const entry = SIZE_GLYPHS.find((g) => g.id === id);
  if (!entry) throw new Error(`unknown size glyph id "${id}"; add it to the size registry first`);
  return entry;
}

/** The registry entries for the ids given, in legend order (the order of the registry, not the input). */
export function sizeGlyphsFor(ids: readonly SizeGlyphId[]): readonly SizeGlyphEntry[] {
  return SIZE_GLYPHS.filter((g) => ids.includes(g.id));
}
