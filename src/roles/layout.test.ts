// @vitest-environment node
// The Role Map layout (07-12, D-31): columns by group, rows by reporting depth, honest lines and the
// focus order. The real role-cards.json is the main case; small synthetic trees pin the edge cases.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROLE_GROUP_IDS, roleCardsSchema } from "../schemas/roleCards.ts";
import { type LayoutCard, layoutRoles, roleTree } from "./layout.ts";

const real = roleCardsSchema.parse(
  JSON.parse(readFileSync("content/roles/role-cards.json", "utf8")),
);
const cards = real.roles as LayoutCard[];

const card = (id: string, group: string, to?: string, stated = false): LayoutCard => ({
  id,
  group,
  reportsTo: to === undefined ? { notStated: true } : { to, stated },
});

describe("layoutRoles on the real cards", () => {
  const layout = layoutRoles(cards);
  const node = (id: string) => layout.nodes.find((n) => n.id === id);

  it("puts all 15 roles in the column of their group, in ROLE_GROUP_IDS order", () => {
    expect(layout.nodes).toHaveLength(15);
    expect(layout.columns.map((c) => c.group)).toEqual([...ROLE_GROUP_IDS]);
    for (const c of cards) {
      expect(node(c.id)?.col).toBe(ROLE_GROUP_IDS.indexOf(c.group as never));
    }
  });

  it("puts roles that report to the board or to no stated line in row 0, and reports one row below", () => {
    for (const id of ["sporting-director", "club-ceo", "head-of-performance", "loan-manager"]) {
      expect(node(id)?.row, id).toBe(0);
    }
    expect(node("head-coach")?.row).toBe(1);
    expect(node("head-of-recruitment")?.row).toBe(1);
    expect(node("academy-director")?.row).toBe(1);
    expect(node("assistant-coach")?.row).toBe(2);
    expect(node("chief-scout")?.row).toBe(2);
    expect(layout.rows).toBe(3);
  });

  it("draws a line only where a line is given, solid only where a source states it", () => {
    const edge = (from: string) => layout.edges.find((e) => e.from === from);
    expect(layout.edges).toHaveLength(7);
    expect(edge("sporting-director")).toMatchObject({ to: "board", stated: true });
    expect(edge("head-coach")).toMatchObject({ to: "sporting-director", stated: true });
    expect(edge("head-of-recruitment")).toMatchObject({ to: "sporting-director", stated: false });
    expect(edge("club-ceo")).toMatchObject({ to: "board", stated: false });
    for (const none of ["head-of-data-science", "head-of-performance-analysis", "loan-manager"]) {
      expect(edge(none), none).toBeUndefined();
    }
    expect(
      layout.edges
        .filter((e) => e.stated)
        .map((e) => e.from)
        .sort(),
    ).toEqual(["head-coach", "sporting-director"]);
  });

  it("visits roles row by row, then column by column", () => {
    const ordered = [...layout.nodes].sort((a, b) => a.order - b.order);
    expect(ordered.map((n) => n.order)).toEqual(ordered.map((_, i) => i));
    for (let i = 1; i < ordered.length; i += 1) {
      const a = ordered[i - 1];
      const b = ordered[i];
      expect(
        a &&
          b &&
          (a.row < b.row ||
            (a.row === b.row && (a.col < b.col || (a.col === b.col && a.slot < b.slot)))),
      ).toBe(true);
    }
  });

  it("keeps every line clear of other roles: sources go last in a stack, entries come first or use the gutter", () => {
    for (const e of layout.edges) {
      const from = node(e.from);
      const same = layout.nodes.filter((n) => n.col === from?.col && n.row === from?.row);
      if (layout.edges.some((x) => x.to === e.from)) {
        expect(from?.slot, `${e.from} has reports`).toBe(Math.max(...same.map((n) => n.slot)));
      }
      if (e.entry === "top") expect(from?.slot === 0 || e.to === "board").toBe(true);
    }
    // The sporting director sits under the CEO in their shared cell, so its board line takes the gutter.
    expect(layout.edges.find((e) => e.from === "sporting-director")?.entry).toBe("gutter");
    expect(layout.edges.find((e) => e.from === "club-ceo")?.entry).toBe("top");
  });
});

describe("layoutRoles edge cases", () => {
  it("places a role with a not-stated line in row 0 with no edge", () => {
    const layout = layoutRoles([card("a", ROLE_GROUP_IDS[0])]);
    expect(layout.nodes[0]).toMatchObject({ row: 0, slot: 0 });
    expect(layout.edges).toEqual([]);
  });

  it("keeps role-cards.json order inside a cell and stacks into slots", () => {
    const layout = layoutRoles([
      card("a", ROLE_GROUP_IDS[1]),
      card("b", ROLE_GROUP_IDS[1]),
      card("c", ROLE_GROUP_IDS[1]),
    ]);
    expect(layout.nodes.map((n) => [n.id, n.slot])).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 2],
    ]);
    expect(layout.slots).toEqual([3]);
  });

  it("does not loop on a reporting cycle and ignores a line to an unknown role", () => {
    const loop = layoutRoles([
      card("a", ROLE_GROUP_IDS[0], "b"),
      card("b", ROLE_GROUP_IDS[0], "a"),
    ]);
    expect(loop.nodes).toHaveLength(2);
    const lost = layoutRoles([card("a", ROLE_GROUP_IDS[0], "nobody")]);
    expect(lost.edges).toEqual([]);
    expect(lost.nodes[0]?.row).toBe(0);
  });
});

describe("roleTree", () => {
  it("is the same tree as the chart, roots in column order", () => {
    const tree = roleTree(cards);
    const ids = (nodes: typeof tree): string[] => nodes.flatMap((n) => [n.id, ...ids(n.children)]);
    expect(ids(tree).sort()).toEqual(cards.map((c) => c.id).sort());
    const sd = tree.find((n) => n.id === "sporting-director");
    expect(sd?.children.map((c) => c.id)).toEqual([
      "head-coach",
      "head-of-recruitment",
      "academy-director",
    ]);
    expect(sd?.children[0]?.children.map((c) => c.id)).toEqual(["assistant-coach"]);
    expect(tree[0]?.id).toBe("club-ceo");
  });
});
