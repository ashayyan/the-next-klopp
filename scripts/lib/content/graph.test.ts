import { describe, expect, it } from "vitest";
import { findCycles } from "./graph.ts";

const graph = (entries: Record<string, string[]>) => new Map(Object.entries(entries));

describe("findCycles", () => {
  it("gives nothing for an acyclic graph", () => {
    expect(findCycles(graph({ a: ["b", "c"], b: ["c"], c: [] }))).toEqual([]);
  });

  it("finds a two-cycle once, starting at the smallest id", () => {
    expect(findCycles(graph({ b: ["a"], a: ["b"] }))).toEqual([["a", "b"]]);
  });

  it("finds a three-cycle once, rotated to the smallest id", () => {
    expect(findCycles(graph({ c: ["a"], a: ["b"], b: ["c"] }))).toEqual([["a", "b", "c"]]);
    expect(findCycles(graph({ b: ["c"], c: ["a"], a: ["b"] }))).toEqual([["a", "b", "c"]]);
  });

  it("reports a self-reference as a one-cycle", () => {
    expect(findCycles(graph({ a: ["a"] }))).toEqual([["a"]]);
  });

  it("reports several cycles in a stable order", () => {
    const edges = graph({ x: ["y"], y: ["x"], a: ["b"], b: ["a"], m: ["a"] });
    expect(findCycles(edges)).toEqual([
      ["a", "b"],
      ["x", "y"],
    ]);
  });

  it("ignores targets that are not nodes of the graph", () => {
    expect(findCycles(graph({ a: ["ghost"] }))).toEqual([]);
  });

  it("walks a 50,000-long chain without overflowing the stack", () => {
    const edges = new Map<string, string[]>();
    const n = 50_000;
    for (let i = 0; i < n; i += 1) edges.set(`n${i}`, i + 1 < n ? [`n${i + 1}`] : []);
    expect(findCycles(edges)).toEqual([]);
    edges.set(`n${n - 1}`, ["n0"]);
    const cycles = findCycles(edges);
    expect(cycles).toHaveLength(1);
    expect(cycles[0]).toHaveLength(n);
  });
});
