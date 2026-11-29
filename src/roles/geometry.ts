// The drawing geometry of the Role Map chart (07-UI-SPEC "Chart geometry", D-31): where each node sits
// in pixels for a given chart width, and the orthogonal elbow of each reporting line. Pure, so the
// geometry is tested without a browser. Nodes are 56 px tall and (width - 6 x 16 px) / 7 wide; tiers are
// 32 px apart; the lines run in that 32 px gap. Every line gets its own exit point and its own lane, so
// a solid line is never drawn on top of a dashed one.
import type { LayoutEdge, RoleLayout } from "./layout.ts";

export const GEO = {
  /** Column head row, then the space before the bar. */
  head: 24,
  headGap: 8,
  bar: 40,
  /** The gap between tiers (and between the bar and the first tier) that the lines run in. */
  gap: 32,
  nodeH: 56,
  slotGap: 8,
  colGap: 16,
  columns: 7,
  /** Largest spread between two lines that leave one role. */
  exitStep: 8,
} as const;

/** How far in from a node's left edge a line meets it. */
const ENTRY_INSET = 20;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DrawnEdge {
  from: string;
  to: string;
  stated: boolean;
  /** SVG path data of the elbow. */
  d: string;
}

export interface ChartGeometry {
  nodeW: number;
  height: number;
  bar: Rect;
  rects: Record<string, Rect>;
  /** Top of each column head, one per column. */
  headX: number[];
  edges: DrawnEdge[];
}

export function nodeWidth(width: number): number {
  return Math.max(40, (width - (GEO.columns - 1) * GEO.colGap) / GEO.columns);
}

const r = (n: number): number => Math.round(n * 100) / 100;

export function chartGeometry(layout: RoleLayout, width: number): ChartGeometry {
  const nodeW = nodeWidth(width);
  const barTop = GEO.head + GEO.headGap;
  const tierTop: number[] = [];
  const tierBottom: number[] = [];
  let y = barTop + GEO.bar + GEO.gap;
  for (let row = 0; row < layout.rows; row += 1) {
    const slots = Math.max(1, layout.slots[row] ?? 1);
    tierTop[row] = y;
    tierBottom[row] = y + slots * GEO.nodeH + (slots - 1) * GEO.slotGap;
    y = (tierBottom[row] ?? y) + GEO.gap;
  }
  const height = layout.rows === 0 ? barTop + GEO.bar : (tierBottom[layout.rows - 1] ?? 0);

  const colX = (col: number): number => col * (nodeW + GEO.colGap);
  const rects: Record<string, Rect> = {};
  for (const node of layout.nodes) {
    rects[node.id] = {
      x: r(colX(node.col)),
      y: r((tierTop[node.row] ?? 0) + node.slot * (GEO.nodeH + GEO.slotGap)),
      w: r(nodeW),
      h: GEO.nodeH,
    };
  }
  const bar: Rect = { x: 0, y: barTop, w: r(width), h: GEO.bar };
  const barBottom = bar.y + bar.h;

  const edges: DrawnEdge[] = [];
  const centre = (rect: Rect): number => rect.x + rect.w / 2;
  // A line meets its role 20 px in from the left, clear of the "Your target" badge in the top-right corner.
  const entryX = (rect: Rect): number => rect.x + Math.min(ENTRY_INSET, rect.w / 2);

  // Lines to the board: straight up from the top edge, or up the gap beside the column.
  for (const edge of layout.edges.filter((e) => e.to === "board")) {
    const rect = rects[edge.from];
    if (!rect) continue;
    const d =
      edge.entry === "top"
        ? `M${r(entryX(rect))} ${rect.y}V${barBottom}`
        : `M${r(rect.x + rect.w)} ${r(rect.y + rect.h / 2)}H${r(rect.x + rect.w + GEO.colGap / 2)}V${barBottom}`;
    edges.push({ from: edge.from, to: edge.to, stated: edge.stated, d });
  }

  // Lines between roles: group by the role they point at, one gap per row.
  const byParent = new Map<string, LayoutEdge[]>();
  for (const edge of layout.edges.filter((e) => e.to !== "board")) {
    byParent.set(edge.to, [...(byParent.get(edge.to) ?? []), edge]);
  }
  const lanesInGap = new Map<number, number>();
  const plan: { edge: LayoutEdge; exitX: number; lane: number; row: number }[] = [];
  const nodeRow = new Map(layout.nodes.map((n) => [n.id, n.row]));
  for (const [parentId, children] of byParent) {
    const parent = rects[parentId];
    if (!parent) continue;
    const row = nodeRow.get(parentId) ?? 0;
    const px = centre(parent);
    const childX = (edge: LayoutEdge): number => centre(rects[edge.from] ?? parent);
    const sameColumn = (edge: LayoutEdge): boolean => Math.abs(childX(edge) - px) <= 0.5;
    const sorted = [...children].sort((a, b) => childX(a) - childX(b));
    const step = Math.min(GEO.exitStep, (nodeW - 16) / Math.max(1, sorted.length));
    // The farthest line on each side runs in the shallowest lane, so no line crosses another.
    const right = sorted.filter((e) => childX(e) > px + 0.5).reverse();
    const left = sorted.filter((e) => childX(e) < px - 0.5);
    let lane = lanesInGap.get(row) ?? 0;
    const laneOf = new Map<LayoutEdge, number>();
    for (const edge of [...right, ...left]) {
      laneOf.set(edge, lane);
      lane += 1;
    }
    lanesInGap.set(row, lane);
    sorted.forEach((edge, index) => {
      const offset = (index - (sorted.length - 1) / 2) * step;
      // A role in the parent's own column hangs straight down, from the point where its line enters it.
      const exitX = sameColumn(edge) ? entryX(rects[edge.from] ?? parent) : px + offset;
      plan.push({ edge, exitX, lane: laneOf.get(edge) ?? -1, row });
    });
  }
  for (const { edge, exitX, lane, row } of plan) {
    const parent = rects[edge.to];
    const child = rects[edge.from];
    if (!parent || !child) continue;
    const startY = parent.y + parent.h;
    const count = Math.max(1, lanesInGap.get(row) ?? 1);
    const laneStep = Math.min(8, (GEO.gap - 12) / Math.max(1, count - 1));
    const laneY = (tierBottom[row] ?? startY) + 6 + Math.max(0, lane) * laneStep;
    const cx = entryX(child);
    let d: string;
    if (lane < 0) {
      // Straight down: the child is in the parent's column.
      d = `M${r(cx)} ${startY}V${child.y}`;
    } else if (edge.entry === "top") {
      d = `M${r(exitX)} ${startY}V${r(laneY)}H${r(cx)}V${child.y}`;
    } else {
      const gx = child.x - GEO.colGap / 2;
      d = `M${r(exitX)} ${startY}V${r(laneY)}H${r(gx)}V${r(child.y + child.h / 2)}H${child.x}`;
    }
    edges.push({ from: edge.from, to: edge.to, stated: edge.stated, d });
  }

  return {
    nodeW: r(nodeW),
    height,
    bar,
    rects,
    headX: Array.from({ length: GEO.columns }, (_, col) => r(colX(col))),
    edges,
  };
}
