// Claim extraction (CONT-05, 05-RESEARCH Pattern 7): every `<Fact>`, `<Stat>`, `<Rule>` and each
// `<Contested>` side of a lesson, in document order, with a deterministic claim id. The id is
// `{stepId}/{component}-{n}` with `n` counted per step and per component from 1, and a Contested
// side is `{stepId}/contested-{n}.side-{k}`. The citation rules (rules/claims.ts), the chip
// numbering (05-09) and the verification record's claim set (05-13) all read this one list.
// Pure: no file access. Erasable TypeScript only.
import type { Root } from "mdast";
import { type ContestedSide, contestedSides } from "./contested.ts";
import {
  asNode,
  enclosingStep,
  isJsxElement,
  lineOf,
  type MdNode,
  stringAttribute,
  walk,
} from "./parse.ts";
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

export { type ContestedSide, contestedSides };

/** The part of a `data` attribute before `#` (the JSON pointer), or `null` when absent. */
export function dataRefOf(data: string | undefined): string | null {
  if (data === undefined) return null;
  const ref = data.split("#")[0]?.trim() ?? "";
  return ref === "" ? null : ref;
}

function claimText(node: MdNode): string {
  return node.type === "mdxJsxTextElement" ? headingText(node) : visibleText(node);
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
    // A `<Rule premierLeague="src-pl-…">` (08-17) also cites the League's source, after the dated Law.
    const league = component === "Rule" ? stringAttribute(node, "premierLeague") : undefined;
    claims.push({
      claimId: base,
      component,
      stepId,
      line,
      sourceIds:
        source !== undefined && source !== ""
          ? [source, ...(league !== undefined && league !== "" ? [league] : [])]
          : [],
      dataRef: component === "Stat" ? dataRefOf(stringAttribute(node, "data")) : null,
      text: claimText(node),
    });
  });
  return claims;
}

/** `data:<dataset>/<version>` for a data ref `<dataset>/<version>/<file>`, else `null`. */
export function dataCitationKey(dataRef: string): string | null {
  const [dataset, version] = dataRef.split("/");
  return dataset && version ? `data:${dataset}/${version}` : null;
}

/**
 * Registry ids per step in order of first appearance: the source-line order and the chip numbers
 * of 05-09 (one id cited twice in a step keeps its number). `aliases` maps an alias to its
 * registry id so both count as one source. With `data: true` a data-bound `<Stat>` also adds its
 * dataset as `data:<dataset>/<version>`, after the claim's own sources (its chip uses that item).
 */
export function stepCitationOrder(
  claims: readonly Claim[],
  aliases: Readonly<Record<string, string>> = {},
  options: { data?: boolean } = {},
): Record<string, string[]> {
  const order: Record<string, string[]> = {};
  const add = (stepId: string, key: string) => {
    const list = order[stepId] ?? [];
    if (!list.includes(key)) list.push(key);
    order[stepId] = list;
  };
  for (const claim of claims) {
    for (const raw of claim.sourceIds) add(claim.stepId, aliases[raw] ?? raw);
    const key = options.data && claim.dataRef !== null ? dataCitationKey(claim.dataRef) : null;
    if (key !== null) add(claim.stepId, key);
  }
  return order;
}
