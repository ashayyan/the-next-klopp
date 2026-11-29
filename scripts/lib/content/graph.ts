// Cycle finder for the lesson prerequisite graph (CONT-02 `prereq-cycle`). Iterative depth-first
// search with three colours, so a long chain cannot exhaust the call stack (threat T-05-24).
// Nodes and edges are visited in sorted order, so the output never depends on insertion order.
// Pure, no imports. Erasable TypeScript only.

/** Smallest-id rotation of a cycle, so the same loop always has the same spelling. */
function rotate(cycle: string[]): string[] {
  let start = 0;
  for (let i = 1; i < cycle.length; i += 1) {
    if ((cycle[i] as string) < (cycle[start] as string)) start = i;
  }
  return [...cycle.slice(start), ...cycle.slice(0, start)];
}

/**
 * One cycle for every back edge of the depth-first search, each reported once and rotated to start
 * at its smallest id, in sorted order. Every cycle of the graph contains at least one back edge, so
 * a graph with a cycle never comes back empty. Targets that are not keys of `edges` are ignored.
 */
export function findCycles(edges: ReadonlyMap<string, readonly string[]>): string[][] {
  const WHITE = 0;
  const GREY = 1;
  const BLACK = 2;
  const colour = new Map<string, number>();
  const found = new Map<string, string[]>();
  const nodes = [...edges.keys()].sort();
  const next = (id: string): string[] =>
    [...new Set(edges.get(id) ?? [])].filter((t) => edges.has(t)).sort();

  for (const root of nodes) {
    if ((colour.get(root) ?? WHITE) !== WHITE) continue;
    const path: string[] = [];
    const frames: { id: string; targets: string[]; at: number }[] = [];
    colour.set(root, GREY);
    path.push(root);
    frames.push({ id: root, targets: next(root), at: 0 });
    while (frames.length > 0) {
      const frame = frames[frames.length - 1] as (typeof frames)[number];
      const target = frame.targets[frame.at];
      if (target === undefined) {
        colour.set(frame.id, BLACK);
        path.pop();
        frames.pop();
        continue;
      }
      frame.at += 1;
      const state = colour.get(target) ?? WHITE;
      if (state === GREY) {
        const cycle = rotate(path.slice(path.indexOf(target)));
        found.set(cycle.join("\u0000"), cycle);
      } else if (state === WHITE) {
        colour.set(target, GREY);
        path.push(target);
        frames.push({ id: target, targets: next(target), at: 0 });
      }
    }
  }
  return [...found.values()].sort((a, b) => {
    const left = a.join("\u0000");
    const right = b.join("\u0000");
    return left < right ? -1 : left > right ? 1 : 0;
  });
}
