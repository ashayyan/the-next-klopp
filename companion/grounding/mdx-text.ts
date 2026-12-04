// Lesson MDX to plain text, one entry per `<Step id="…">` block (ADR 0031, CONTEXT D-01). The
// companion never renders MDX: it needs the words a step teaches, the registry ids its Fact and Rule
// blocks cite, and the two sides of a Contested block. Regex-based on purpose: lesson MDX is authored
// to a small, validated component set, and this file must stay dependency-free.

export interface ContestedSide {
  claim: string;
  source: string;
}

export interface MdxStep {
  id: string;
  heading: string;
  text: string;
  sources: string[];
  contested: ContestedSide[] | null;
}

const STEP = /<Step\s+id="([^"]+)"\s*>([\s\S]*?)<\/Step>/g;
const CONTESTED = /<Contested\s+sides=\{\[([\s\S]*?)\]\}\s*>([\s\S]*?)<\/Contested>/g;
const SIDE = /claim:\s*"((?:[^"\\]|\\.)*)"\s*,\s*source:\s*"([^"]+)"/g;
const SOURCE_ATTR = /\b(?:source|premierLeague)="([^"]+)"/g;

/** The sides of every Contested block in a piece of MDX, in order. */
export function contestedSides(body: string): ContestedSide[] {
  const sides: ContestedSide[] = [];
  for (const block of body.matchAll(CONTESTED)) {
    for (const side of (block[1] ?? "").matchAll(SIDE)) {
      sides.push({ claim: (side[1] ?? "").replace(/\\"/g, '"'), source: side[2] ?? "" });
    }
  }
  return sides;
}

/** Strip components, markdown marks and extra space; keep the words a learner reads. */
export function plainText(body: string): string {
  return (
    body
      // A Contested block becomes its two claims followed by its own note.
      .replace(CONTESTED, (_all, sidesText: string, inner: string) => {
        const claims = [...sidesText.matchAll(SIDE)].map((s) => (s[1] ?? "").replace(/\\"/g, '"'));
        return ` Contested. ${claims.map((c, i) => `Side ${i + 1}: ${c}`).join(" ")} ${inner} `;
      })
      // Self-closing components (Visual, ReplicaFrame, SizeStill) carry no words.
      .replace(/<[A-Z][A-Za-z]*\b[^<>]*\/>/g, " ")
      // Opening and closing tags of wrapping components keep their inner words.
      .replace(/<\/?[A-Z][A-Za-z]*\b[^<>]*>/g, " ")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\*\*|__|`/g, "")
      .replace(/\s+([.,;:!?])/g, "$1")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** Every `## ` heading's text in a step body (the first is the step's heading). */
function firstHeading(body: string): string {
  const match = /^##\s+(.+)$/m.exec(body);
  return match ? plainText(match[1] ?? "") : "";
}

/** One entry per Step block, in file order. */
export function mdxSteps(mdx: string): MdxStep[] {
  const steps: MdxStep[] = [];
  for (const match of mdx.matchAll(STEP)) {
    const id = match[1] ?? "";
    const body = match[2] ?? "";
    const sources = [...new Set([...body.matchAll(SOURCE_ATTR)].map((m) => m[1] ?? ""))].filter(
      (s) => s.startsWith("src-"),
    );
    const sides = contestedSides(body);
    steps.push({
      id,
      heading: firstHeading(body),
      text: plainText(body),
      sources: [...new Set([...sources, ...sides.map((s) => s.source)])],
      contested: sides.length > 0 ? sides : null,
    });
  }
  return steps;
}
