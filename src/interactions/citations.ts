// The registry sources an interaction draws on its own screen, apart from the lesson's text. The
// build adds them to the screen's citation list (after the sources the text cites), so a source chip
// the interaction renders carries the number of an item in the screen's source line (08-26).
// No React here: the build script imports this file too.

/** The Law 1 source every figure on the pitch explorer's screen comes from (its readout's Rule). */
export const LAW1_SOURCE = "src-ifab-laws-2026-27";

const SOURCES: Readonly<Record<string, readonly string[]>> = {
  "pitch-explorer": [LAW1_SOURCE],
};

/** The registry ids interaction `id` renders a chip for, in the order the chips appear. */
export function interactionSources(id: string): readonly string[] {
  return Object.hasOwn(SOURCES, id) ? (SOURCES[id] ?? []) : [];
}
