// Step extraction: one record per top-level `<Step>` with its heading, line and visible words.
// Word counting follows 05-RESEARCH Pitfall 1 so the validator and `review:screens` agree:
// inside a paragraph, text and inline-element text join with no space ("line" + "." is one word);
// blocks join with one space; code, inline code, image alt, every JSX attribute value and the
// whole `<Visual>` subtree (rendered outside `[data-lesson-step]`) add nothing. Each `<Contested>`
// side's `claim` counts as one block after the topic: the panel shows it. A `<Stat>` adds its
// value and unit to the word count (not to `text`), because the step renders them.
// `<Visual>` children are counted apart as `visualWords` (WR-02): they render in the visual region
// of the same screen, so screen-words adds them to the step's words, and the walker compares them
// with the `[data-visual]` text. Erasable TypeScript only.
import type { Root } from "mdast";
import { countWords } from "../words.ts";
import { contestedSides } from "./contested.ts";
import { asNode, lineOf, type MdNode, stringAttribute } from "./parse.ts";

export interface StepInfo {
  /** The `id` attribute (empty string when missing or not a plain string). */
  id: string;
  /** Line of the opening `<Step>` tag. */
  line: number;
  /** Text of the first depth-2 heading among the step's blocks, or `null`. */
  heading: string | null;
  /** Visible text, whitespace collapsed. */
  text: string;
  words: number;
  /** Words of the step's `<Visual>` children (shown in the visual region of the same screen). */
  visualWords: number;
}

/** Nodes that render nothing a learner reads as lesson text. */
const SILENT = new Set([
  "code",
  "inlineCode",
  "image",
  "imageReference",
  "definition",
  "html",
  "yaml",
  "mdxjsEsm",
  "mdxFlowExpression",
  "mdxTextExpression",
]);

/** Blocks whose children are phrasing content: their text joins with no separator. */
const PHRASING_PARENTS = new Set(["paragraph", "heading", "tableCell"]);

function isVisual(node: MdNode): boolean {
  return (
    (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") &&
    node.name === "Visual"
  );
}

function inlineText(node: MdNode): string {
  if (SILENT.has(node.type) || isVisual(node)) return "";
  if (node.type === "text") return typeof node.value === "string" ? node.value : "";
  if (node.type === "break") return " ";
  return (node.children ?? []).map(inlineText).join("");
}

function collectBlocks(node: MdNode, out: string[]): void {
  if (SILENT.has(node.type) || isVisual(node)) return;
  if (PHRASING_PARENTS.has(node.type)) {
    out.push(inlineText(node));
    return;
  }
  for (const child of node.children ?? []) collectBlocks(child, out);
  // The Contested panel shows each side's claim after the topic, so the learner reads it (05-09).
  if (node.type === "mdxJsxFlowElement" && node.name === "Contested") {
    for (const side of contestedSides(node)) out.push(side.claim);
  }
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Visible text of one block-level node (a Step, or any flow element inside it). */
export function visibleText(node: MdNode): string {
  const blocks: string[] = [];
  for (const child of node.children ?? []) collectBlocks(child, blocks);
  return collapse(
    blocks
      .map(collapse)
      .filter((b) => b !== "")
      .join(" "),
  );
}

/** Text of a heading node, formatting and code removed. */
export function headingText(node: MdNode): string {
  return collapse(inlineText(node));
}

function isStat(node: MdNode): boolean {
  return (
    (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") && node.name === "Stat"
  );
}

/**
 * Words a `<Stat>` shows that its MDX text does not hold: the value (one token, whether authored
 * or read from data) and its unit. Counted outside `<Visual>`, as the step region renders them.
 */
export function statWords(node: MdNode): number {
  if (SILENT.has(node.type) || isVisual(node)) return 0;
  const own = isStat(node) ? 1 + countWords(stringAttribute(node, "unit") ?? "") : 0;
  return own + (node.children ?? []).reduce((sum, child) => sum + statWords(child), 0);
}

/** The `<Visual>` elements inside a step, outermost only, in document order. */
function visualNodes(node: MdNode, out: MdNode[] = []): MdNode[] {
  for (const child of node.children ?? []) {
    if (isVisual(child)) out.push(child);
    else visualNodes(child, out);
  }
  return out;
}

/**
 * Words the step's `<Visual>` children show (prose plus any `<Stat>` value and unit), by the same
 * rule as the step body. Attributes such as `scene` add nothing.
 */
export function visualWords(step: MdNode): number {
  return visualNodes(step).reduce(
    (sum, visual) =>
      sum +
      countWords(visibleText(visual)) +
      (visual.children ?? []).reduce((n, child) => n + statWords(child), 0),
    0,
  );
}

/** The top-level `<Step>` elements of a lesson, in document order. */
export function stepNodes(tree: Root): MdNode[] {
  return (asNode(tree).children ?? []).filter(
    (n) => n.type === "mdxJsxFlowElement" && n.name === "Step",
  );
}

export function extractSteps(tree: Root): StepInfo[] {
  return stepNodes(tree).map((node) => {
    const heading = (node.children ?? []).find((c) => c.type === "heading" && c.depth === 2);
    const text = visibleText(node);
    return {
      id: stringAttribute(node, "id") ?? "",
      line: lineOf(node),
      heading: heading ? headingText(heading) : null,
      text,
      words: countWords(text) + statWords(node),
      visualWords: visualWords(node),
    };
  });
}
