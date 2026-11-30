// @vitest-environment node
// The drawing geometry of the Role Map (07-12): node sizes, tier gaps and the elbows of the real cards.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { roleCardsSchema } from "../schemas/roleCards.ts";
import { chartGeometry, GEO, nodeWidth } from "./geometry.ts";
import { type LayoutCard, layoutRoles } from "./layout.ts";

const cards = roleCardsSchema.parse(
  JSON.parse(readFileSync("content/roles/role-cards.json", "utf8")),
).roles as LayoutCard[];
const layout = layoutRoles(cards);

describe("chartGeometry", () => {
  it("makes each node (width - 6 x 16) / 7 wide and 56 tall, with 32 between tiers", () => {
    const geo = chartGeometry(layout, 984);
    expect(geo.nodeW).toBeCloseTo(nodeWidth(984), 1);
    expect(nodeWidth(984)).toBeCloseTo((984 - 96) / 7, 5);
    for (const rect of Object.values(geo.rects)) expect(rect.h).toBe(56);
    const head = geo.rects["head-coach"];
    const sd = geo.rects["sporting-director"];
    const ceo = geo.rects["club-ceo"];
    expect(ceo && sd && sd.y - ceo.y).toBe(GEO.nodeH + GEO.slotGap);
    // Tier 0 is three slots tall (the data column), so tier 1 starts 32 below it.
    expect(head && ceo && head.y - ceo.y).toBe(3 * GEO.nodeH + 2 * GEO.slotGap + GEO.gap);
  });

  it("draws one path per line, starting at the parent and ending at the child or the bar", () => {
    const geo = chartGeometry(layout, 984);
    expect(geo.edges).toHaveLength(layout.edges.length);
    for (const edge of geo.edges) expect(edge.d.startsWith("M")).toBe(true);
    const boardEnd = geo.bar.y + geo.bar.h;
    for (const edge of geo.edges.filter((e) => e.to === "board")) {
      expect(edge.d.endsWith(`V${boardEnd}`)).toBe(true);
    }
    const toCoach = geo.edges.find((e) => e.from === "head-coach");
    expect(toCoach?.stated).toBe(true);
    expect(toCoach?.d.endsWith(`V${geo.rects["head-coach"]?.y}`)).toBe(true);
  });

  it("gives every line from one role its own exit point and lane", () => {
    const geo = chartGeometry(layout, 984);
    const fromSd = geo.edges.filter((e) => e.to === "sporting-director");
    expect(fromSd).toHaveLength(3);
    const exits = fromSd.map((e) => e.d.split("V")[0]);
    expect(new Set(exits).size).toBe(3);
    const lanes = fromSd.map((e) => e.d.split("V")[1]?.split("H")[0]);
    expect(new Set(lanes).size).toBe(3);
  });

  it("keeps the whole chart inside its height and never lets a node leave the width", () => {
    for (const width of [976, 984, 1376]) {
      const geo = chartGeometry(layout, width);
      for (const rect of Object.values(geo.rects)) {
        expect(rect.x + rect.w).toBeLessThanOrEqual(width + 0.01);
        expect(rect.y + rect.h).toBeLessThanOrEqual(geo.height);
      }
    }
  });
});
