// Claim extraction (CONT-05, 05-RESEARCH Pattern 7): every `<Fact>`, `<Stat>`, `<Rule>` and each
// `<Contested>` side of a lesson, in document order, with a deterministic claim id. The id is
// `{stepId}/{component}-{n}` with `n` counted per step and per component from 1, and a Contested
// side is `{stepId}/contested-{n}.side-{k}`. The citation rules (rules/claims.ts), the chip
// numbering (05-09) and the verification record's claim set (05-13) all read this one list.
// Pure: no file access. Erasable TypeScript only.
import type { Root } from "mdast";
import { asNode, isJsxElement, lineOf, type MdNode, stringAttribute, walk } from "./parse.ts";
import { headingText, visibleText } from "./steps.ts";

export const CLAIM_COMPONENTS = ["Fact", "Stat", "Rule", "Contested"] as const;
export type ClaimComponent = (typeof CLAIM_COMPONENTS)[number];

export interface Claim {
  claimId: string;
  component: ClaimComponent;
  /** `id` of the enclosing top-level `<Step>`, or `""` outside every step. */
  stepId: string;
  line: number;
  /** Registry ids or aliases as written; empty for a data-bound `<Stat>` with no `source`. */
  sourceIds: string[];
  /** `<dataset>/<version>/<file>` of a `<Stat data="…#…">` (the part before `#`), else `null`. */
  dataRef: string | null;
  /** The claim's own words: element text, or the side's `claim` string. */
  text: string;
}

const CLAIM_SET = new Set<string>(CLAIM_COMPONENTS);

export interface ContestedSide {
  claim: string;
  source: string;
}

interface EsNode {
  type: string;
  [key: string]: unknown;
}

const asEs = (value: unknown): EsNode | null =>
  typeof value === "object" && value !== null && typeof (value as EsNode).type === "string"
    ? (value as EsNode)
    : null;

function sideOf(raw: unknown): ContestedSide | null {
  const object = asEs(raw);
  if (object?.type !== "ObjectExpression" || !Array.isArray(object.properties)) return null;
  const side: Partial<ContestedSide> = {};
  for (const p of object.properties) {
    const property = asEs(p);
    if (property?.type !== "Property" || property.computed === true) return null;
    const key = asEs(property.key);
    const name =
      key?.type === "Identifier" ? key.name : key?.type === "Literal" ? key.value : undefined;
    const value = asEs(property.value);
    if (value?.type !== "Literal" || typeof value.value !== "string") return null;
    if (name === "claim" || name === "source") side[name] = value.value;
  }
  return typeof side.claim === "string" && typeof side.source === "string"
    ? { claim: side.claim, source: side.source }
    : null;
}

/**
 * The sides of `<Contested sides={[…]}>` when written as a static array literal; `[]` otherwise
 * (a computed `sides` is the `mdx-code` rule's to report, so it yields no claims here).
 */
export function contestedSides(node: MdNode): ContestedSide[] {
  const attribute = (node.attributes ?? []).find(
    (a) => a.type === "mdxJsxAttribute" && a.name === "sides",
  );
  const value = attribute?.value;
  if (typeof value !== "object" || value === null) return [];
  const program = asEs(value.data?.estree);
  const body = program && Array.isArray(program.body) ? program.body : [];
  const statement = body.length === 1 ? asEs(body[0]) : null;
  const array = statement?.type === "ExpressionStatement" ? asEs(statement.expression) : null;
  if (array?.type !== "ArrayExpression" || !Array.isArray(array.elements)) return [];
  const sides = array.elements.map(sideOf);
  return sides.every((s) => s !== null) ? (sides as ContestedSide[]) : [];
}

/** The part of a `data` attribute before `#` (the JSON pointer), or `null` when absent. */
export function dataRefOf(data: string | undefined): string | null {
  if (data === undefined) return null;
  const ref = data.split("#")[0]?.trim() ?? "";
  return ref === "" ? null : ref;
}

function claimText(node: MdNode): string {
  return node.type === "mdxJsxTextElement" ? headingText(node) : visibleText(node);
}

function enclosingStep(ancestors: readonly MdNode[]): string {
  const step = ancestors.find((a) => a.type === "mdxJsxFlowElement" && a.name === "Step");
  return step ? (stringAttribute(step, "id") ?? "") : "";
}

/** Every claim of a lesson in document order (depth first, opening tag order). */
export function extractClaims(tree: Root): Claim[] {
  const claims: Claim[] = [];
  const counters = new Map<string, number>();
  walk(asNode(tree), (node, ancestors) => {
    if (!isJsxElement(node) || typeof node.name !== "string" || !CLAIM_SET.has(node.name)) return;
    const component = node.name as ClaimComponent;
    const stepId = enclosingStep(ancestors);
    const key = `${stepId}\u0000${component}`;
    const n = (counters.get(key) ?? 0) + 1;
    counters.set(key, n);
    const base = `${stepId}/${component.toLowerCase()}-${n}`;
    const line = lineOf(node);

    if (component === "Contested") {
      contestedSides(node).forEach((side, i) => {
        claims.push({
          claimId: `${base}.side-${i + 1}`,
          component,
          stepId,
          line,
          sourceIds: [side.source],
          dataRef: null,
          text: side.claim,
        });
      });
      return;
    }

    const source = stringAttribute(node, "source");
    claims.push({
      claimId: base,
      component,
      stepId,
      line,
      sourceIds: source !== undefined && source !== "" ? [source] : [],
      dataRef: component === "Stat" ? dataRefOf(stringAttribute(node, "data")) : null,
      text: claimText(node),
    });
  });
  return claims;
}

/**
 * Registry ids per step in order of first appearance: the source-line order and the chip numbers
 * of 05-09 (one id cited twice in a step keeps its number). `aliases` maps an alias to its
 * registry id so both count as one source.
 */
export function stepCitationOrder(
  claims: readonly Claim[],
  aliases: Readonly<Record<string, string>> = {},
): Record<string, string[]> {
  const order: Record<string, string[]> = {};
  for (const claim of claims) {
    for (const raw of claim.sourceIds) {
      const id = aliases[raw] ?? raw;
      const list = order[claim.stepId] ?? [];
      if (!list.includes(id)) list.push(id);
      order[claim.stepId] = list;
    }
  }
  return order;
}
