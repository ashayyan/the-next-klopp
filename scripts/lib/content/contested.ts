// The sides of a `<Contested sides={[…]}>` written as a static array literal (05-03 Pattern 2).
// Shared by the claim extractor (claims.ts) and the step word count (steps.ts), which counts each
// side's claim because the Contested panel shows it. Pure; no file access. Erasable TypeScript only.
import type { MdNode } from "./parse.ts";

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
