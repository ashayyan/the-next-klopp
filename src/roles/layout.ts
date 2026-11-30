// The pure layout of the Role Map (07-12, D-31): which column and row each role sits in, the reporting
// lines between them and the order a keyboard visits them. A role's column is its group, in
// ROLE_GROUP_IDS order. Its row is its depth in the reportsTo tree: a role that reports to the board,
// or whose reporting line no source states, is in row 0; a role that reports to another role is one row
// below it. Several roles of one column and row are stacked in slots. The order of the stack keeps every
// line clear of a role it does not belong to: a role that other roles report to goes last (its lines
// leave from its bottom edge), and a role that something reports to goes first (its line enters from the
// top). A line that still cannot reach its role from the top is flagged `gutter`; the chart then draws
// it in the 16 px gap beside the column. No drawing happens here, so this is tested without a browser.
import { ROLE_GROUP_IDS } from "../schemas/roleCards.ts";

/** The part of a role card the layout reads. */
export interface LayoutCard {
  id: string;
  group: string;
  reportsTo: { notStated: true } | { to: string; stated: boolean };
}

export interface LayoutNode {
  id: string;
  /** Column index: the position of the role's group in ROLE_GROUP_IDS. */
  col: number;
  /** Row index: depth in the reportsTo tree, board children and not-stated roles at 0. */
  row: number;
  /** Place in the stack of roles that share this column and row (0 is the top one). */
  slot: number;
  /** Position in the focus order: row by row, then column by column, then slot. */
  order: number;
}

export interface LayoutEdge {
  /** The role that reports. */
  from: string;
  /** The role it reports to, or "board" for the bar "Owners and board". */
  to: string;
  /** True when a cited source states the line (drawn solid); false when it is the typical structure (dashed). */
  stated: boolean;
  /** `top`: the line meets the role at its top edge. `gutter`: it comes down the gap beside the column. */
  entry: "top" | "gutter";
}

export interface RoleLayout {
  columns: { group: string; ids: string[] }[];
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  /** The number of rows (tiers). */
  rows: number;
  /** Per row: how many slots its tallest column needs. */
  slots: number[];
}

/** A node in the nested list: the same tree as the chart, by reporting line. */
export interface TreeNode {
  id: string;
  children: TreeNode[];
}

/** The role a card reports to, or null when it reports to the board, to nobody known, or to no stated line. */
function parentOf(card: LayoutCard, known: ReadonlySet<string>): string | null {
  if ("notStated" in card.reportsTo) return null;
  return known.has(card.reportsTo.to) ? card.reportsTo.to : null;
}

export function layoutRoles(cards: readonly LayoutCard[]): RoleLayout {
  const known = new Set(cards.map((c) => c.id));
  const byId = new Map(cards.map((c) => [c.id, c]));

  const depth = new Map<string, number>();
  const depthOf = (id: string, seen: ReadonlySet<string>): number => {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    const card = byId.get(id);
    const parent = card ? parentOf(card, known) : null;
    // A cycle in the data would never end: stop at the first repeat and treat it as a top role.
    const value =
      parent === null || seen.has(parent) ? 0 : depthOf(parent, new Set([...seen, id])) + 1;
    depth.set(id, value);
    return value;
  };

  const edges: LayoutEdge[] = [];
  const incoming = new Set<string>();
  const outgoing = new Set<string>();
  const boardChild = new Set<string>();
  for (const card of cards) {
    if ("notStated" in card.reportsTo) continue;
    if (card.reportsTo.to === "board") {
      boardChild.add(card.id);
    } else if (known.has(card.reportsTo.to)) {
      incoming.add(card.id);
      outgoing.add(card.reportsTo.to);
    }
  }

  const rank = (id: string): number => {
    if (incoming.has(id)) return 0;
    if (outgoing.has(id)) return 3;
    return boardChild.has(id) ? 1 : 2;
  };

  const cell = new Map<string, string[]>();
  for (const card of cards) {
    const col = ROLE_GROUP_IDS.indexOf(card.group as (typeof ROLE_GROUP_IDS)[number]);
    const key = `${Math.max(col, 0)}:${depthOf(card.id, new Set())}`;
    cell.set(key, [...(cell.get(key) ?? []), card.id]);
  }

  const nodes: LayoutNode[] = [];
  for (const [key, ids] of cell) {
    const [col, row] = key.split(":").map(Number) as [number, number];
    // Array.prototype.sort is stable, so equal ranks keep the order of role-cards.json.
    const stacked = [...ids].sort((a, b) => rank(a) - rank(b));
    for (const [slot, id] of stacked.entries()) nodes.push({ id, col, row, slot, order: 0 });
  }
  nodes.sort((a, b) => a.row - b.row || a.col - b.col || a.slot - b.slot);
  for (const [index, node] of nodes.entries()) node.order = index;
  const nodeOf = new Map(nodes.map((n) => [n.id, n]));

  for (const card of cards) {
    if ("notStated" in card.reportsTo) continue;
    const to = card.reportsTo.to;
    if (to !== "board" && !known.has(to)) continue;
    const slot = nodeOf.get(card.id)?.slot ?? 0;
    edges.push({
      from: card.id,
      to,
      stated: card.reportsTo.stated,
      entry: slot === 0 || to === "board" ? "top" : "gutter",
    });
  }
  // A board line from a stacked role would cross the role above it; it takes the gap beside the column.
  for (const edge of edges) {
    if (edge.to === "board" && (nodeOf.get(edge.from)?.slot ?? 0) > 0) edge.entry = "gutter";
  }

  const rows = nodes.reduce((max, n) => Math.max(max, n.row + 1), 0);
  const slots = Array.from({ length: rows }, (_, row) =>
    nodes.filter((n) => n.row === row).reduce((max, n) => Math.max(max, n.slot + 1), 0),
  );
  const columns = ROLE_GROUP_IDS.map((group, col) => ({
    group: group as string,
    ids: nodes.filter((n) => n.col === col).map((n) => n.id),
  }));
  return { columns, nodes, edges, rows, slots };
}

/** The nested list of the same roles: roots first (column order), each role's reports beneath it. */
export function roleTree(cards: readonly LayoutCard[]): TreeNode[] {
  const layout = layoutRoles(cards);
  const known = new Set(cards.map((c) => c.id));
  const cardOf = new Map(cards.map((c) => [c.id, c]));
  const order = new Map(layout.nodes.map((n) => [n.id, n.order]));
  const build = (id: string, seen: ReadonlySet<string>): TreeNode => ({
    id,
    children: cards
      .filter((c) => c.id !== id && !seen.has(c.id) && parentOf(c, known) === id)
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
      .map((c) => build(c.id, new Set([...seen, id]))),
  });
  return cards
    .filter((c) => {
      const card = cardOf.get(c.id);
      return card ? parentOf(card, known) === null : false;
    })
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .map((c) => build(c.id, new Set()));
}
