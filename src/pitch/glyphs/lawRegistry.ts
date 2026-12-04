// The Law notation vocabulary (ADR 0023). These glyphs come from a law interaction's state, not from
// scene data, so they have their own registry beside the scene one (`registry.ts`), the answer one
// and the size one: the scene registry is derived from scene data and its tests require the
// glyph-sheet scene to contain every id. The legend takes every list. The words change only
// through a decision record. The order of LAW_GLYPHS is the legend order.
import type { ComponentType } from "react";
import {
  ArmZoneSwatch,
  BallPlayedSwatch,
  LeadingPartSwatch,
  OffsideAttackerSwatch,
  OffsideLineSwatch,
} from "./LawGlyphs.tsx";

export type LawGlyphId =
  | "offside-line"
  | "arm-zone"
  | "offside-attacker"
  | "leading-part"
  | "ball-played";

export interface LawGlyphEntry {
  id: LawGlyphId;
  /** Legend label. */
  label: string;
  /** Legend description. */
  description: string;
  /** Draws the glyph in a 32 x 20 px legend swatch. */
  sample: ComponentType<{ text?: string | null }>;
}

export const LAW_GLYPHS: readonly LawGlyphEntry[] = [
  {
    id: "offside-line",
    label: "Offside line",
    description: "Long dashes across the pitch: the line an attacker must not be ahead of.",
    sample: OffsideLineSwatch,
  },
  {
    id: "arm-zone",
    label: "Arms and hands: never count",
    description: "Dashed outline, no fill: the part of the body that never counts for offside.",
    sample: ArmZoneSwatch,
  },
  {
    id: "offside-attacker",
    label: "Attacker the call is about",
    description: "Orange disc with a shirt number: the attacker whose position the call judges.",
    sample: OffsideAttackerSwatch,
  },
  {
    id: "leading-part",
    label: "Front of the body: head, body or feet",
    description: "Short chalk line: the foremost part of the attacker that counts for offside.",
    sample: LeadingPartSwatch,
  },
  {
    id: "ball-played",
    label: "Ball, where it is played",
    description: "Chalk ring and centre dot: the ball at the moment it is played.",
    sample: BallPlayedSwatch,
  },
];

/** Law glyph ids in legend order. */
export const LAW_GLYPH_IDS: readonly LawGlyphId[] = LAW_GLYPHS.map((g) => g.id);

/** Looks an id up. An id that is not registered is an error, never a silent draw. */
export function lawGlyph(id: string): LawGlyphEntry {
  const entry = LAW_GLYPHS.find((g) => g.id === id);
  if (!entry) throw new Error(`unknown law glyph id "${id}"; add it to the law registry first`);
  return entry;
}

/** The registry entries for the ids given, in legend order (the order of the registry, not the input). */
export function lawGlyphsFor(ids: readonly LawGlyphId[]): readonly LawGlyphEntry[] {
  return LAW_GLYPHS.filter((g) => ids.includes(g.id));
}
