// @vitest-environment node
// The pitch-size notation (07-04, ADR 0016): two glyphs with their own registry, token colours only,
// shape and words that carry the meaning, and a legend that lists a size glyph only when it is drawn.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Legend } from "../legend/Legend.tsx";
import { Pitch } from "../Pitch.tsx";
import { ANSWER_GLYPH_IDS } from "./answerRegistry.ts";
import { GLYPH_IDS } from "./registry.ts";
import {
  CornerHandleGlyph,
  DIMENSION_TICK_PX,
  DimensionGlyph,
  DimensionSwatch,
  SizeBoundShape,
  ZONE_DASH,
  ZoneInternationalSwatch,
  ZoneLaw1Swatch,
} from "./SizeGlyphs.tsx";
import { SIZE_GLYPH_IDS, SIZE_GLYPHS, sizeGlyph, sizeGlyphsFor } from "./sizeRegistry.ts";

function onPitch(node: React.ReactNode): string {
  return renderToStaticMarkup(
    <Pitch title="test" length={90} width={45} frame={{ length: 120, width: 90 }}>
      {node}
    </Pitch>,
  );
}

/** The markup of the `<g data-glyph="id" ...>` element and everything inside it. */
function glyphMarkup(markup: string, id: string): string {
  const start = markup.indexOf(`<g data-glyph="${id}"`);
  expect(start, `data-glyph="${id}" is drawn`).toBeGreaterThanOrEqual(0);
  const end = markup.indexOf("</g>", start);
  return markup.slice(start, end);
}

describe("size registry (ADR 0016)", () => {
  it("holds corner-handle, the two zones (ADR 0021), size-bound and dimension (ADR 0023), with their legend words", () => {
    expect(SIZE_GLYPH_IDS).toEqual([
      "corner-handle",
      "zone-law1",
      "zone-international",
      "size-bound",
      "dimension",
    ]);
    expect(SIZE_GLYPHS.map((g) => g.label)).toEqual([
      "Pitch corner (drag it)",
      "Law 1 zone",
      "International zone",
      "Law 1 limit",
      "Measurement",
    ]);
  });

  it("draws the two zones with the zone colour and different edge dashes, one swatch each", () => {
    const law1 = renderToStaticMarkup(<ZoneLaw1Swatch />);
    const intl = renderToStaticMarkup(<ZoneInternationalSwatch />);
    for (const html of [law1, intl]) {
      expect(html).toContain(`fill="var(--zone-fill)"`);
      expect(html).toContain(`stroke="var(--zone-line)"`);
    }
    expect(law1).toContain(`stroke-dasharray="${ZONE_DASH.law1}"`);
    expect(intl).toContain(`stroke-dasharray="${ZONE_DASH.international}"`);
    expect(ZONE_DASH.law1).not.toBe(ZONE_DASH.international);
  });

  it("never reuses a scene or answer glyph id", () => {
    for (const id of SIZE_GLYPH_IDS) {
      expect(GLYPH_IDS as readonly string[]).not.toContain(id);
      expect(ANSWER_GLYPH_IDS as readonly string[]).not.toContain(id);
    }
  });

  it("returns only the ids given, in registry order, and throws for an id it does not hold", () => {
    expect(sizeGlyphsFor(["size-bound", "corner-handle"]).map((g) => g.id)).toEqual([
      "corner-handle",
      "size-bound",
    ]);
    expect(sizeGlyphsFor([])).toEqual([]);
    expect(() => sizeGlyph("nonsense")).toThrow(/unknown size glyph id/);
  });
});

describe("corner-handle", () => {
  const g = glyphMarkup(onPitch(<CornerHandleGlyph at={{ x: 90, y: 45 }} />), "corner-handle");

  it("is a rounded square with a highlight edge on a label surface and an ink diagonal", () => {
    expect(g).toContain("<rect");
    expect(g).toContain('fill="var(--label-bg)"');
    expect(g).toContain('stroke="var(--highlight)"');
    expect(g).toContain('stroke-width="2"');
    expect(g).toContain("<line");
    expect(g).toContain('stroke="var(--ink)"');
    expect(g).toContain('stroke-width="1.5"');
  });

  it("is 22 px square: the side is 22 user units per pixel", () => {
    const side = Number(/<rect[^>]* width="([^"]+)"/.exec(g)?.[1]);
    const radius = Number(/<rect[^>]* rx="([^"]+)"/.exec(g)?.[1]);
    expect(side / radius).toBeCloseTo(11, 6);
  });

  it("uses token colours only, no hex and no answer or team colour", () => {
    expect(g).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    for (const token of ["--answer-yours", "--answer-key", "--accent", "--team-a", "--team-b"]) {
      expect(g).not.toContain(token);
    }
  });
});

describe("size-bound", () => {
  const g = glyphMarkup(onPitch(<SizeBoundShape length={120} width={90} />), "size-bound");

  it("is a 1.5 px dashed --pitch-line rectangle from the pitch origin", () => {
    expect(g).toContain("<rect");
    expect(g).toContain('x="0"');
    expect(g).toContain('y="0"');
    expect(g).toContain('width="120"');
    expect(g).toContain('height="90"');
    expect(g).toContain('stroke="var(--pitch-line)"');
    expect(g).toContain('stroke-width="1.5"');
    expect(g).toContain("stroke-dasharray");
    expect(g).toContain('fill="none"');
  });

  it("uses token colours only", () => {
    expect(g).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(g).not.toContain("--highlight");
  });
});

describe("dimension (ADR 0023)", () => {
  const from = { x: 0, y: 10 };
  const to = { x: 9.15, y: 10 };
  const markup = onPitch(<DimensionGlyph from={from} to={to} value="9.15 m" />);
  const g = glyphMarkup(markup, "dimension");
  const lines = [...g.matchAll(/<line [^>]*>/g)].map((m) => m[0]);

  it("is a 1 px --ink-muted line with two end ticks, no hex and no other colour token", () => {
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toContain('stroke="var(--ink-muted)"');
      expect(line).toContain('stroke-width="1"');
    }
    expect(g).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    for (const token of ["--highlight", "--answer-yours", "--answer-key", "--team-a", "--team-b"]) {
      expect(g).not.toContain(token);
    }
  });

  it("draws 6 px ticks across each end of the line", () => {
    const ticks = lines.filter((l) => l.includes('data-part="dimension-tick"'));
    expect(ticks).toHaveLength(2);
    // The test pitch has a 120 m frame and 3 m run-off: 126 m across 960 px.
    const u = 126 / 960;
    for (const tick of ticks) {
      const n = (a: string) => Number(new RegExp(` ${a}="([^"]+)"`).exec(tick)?.[1]);
      expect(n("x1")).toBeCloseTo(n("x2"), 6); // the line runs along x, so the tick is vertical
      expect(Math.abs(n("y2") - n("y1")) / u).toBeCloseTo(DIMENSION_TICK_PX, 0);
    }
  });

  it("holds the value it is given in a chip, never a computed one", () => {
    expect(g).toContain('data-part="dimension-value"');
    expect(g).toContain(">9.15 m<");
    expect(g).toContain('fill="var(--label-bg)"');
    const other = glyphMarkup(
      onPitch(<DimensionGlyph from={from} to={{ x: 20, y: 10 }} value="a figure" />),
      "dimension",
    );
    expect(other).toContain(">a figure<");
  });

  it("draws a swatch and keeps the chip on the pitch for a vertical pitch", () => {
    expect(renderToStaticMarkup(<DimensionSwatch />)).toContain('data-glyph="dimension"');
    const vertical = renderToStaticMarkup(
      <Pitch title="test" orientation="vertical">
        <DimensionGlyph from={from} to={to} value="9.15 m" />
      </Pitch>,
    );
    expect(vertical).toContain(">9.15 m<");
  });
});

describe("legend", () => {
  it("lists a size entry only when that glyph is drawn, after the other entries", () => {
    const none = renderToStaticMarkup(<Legend scene={null} density={false} />);
    expect(none).not.toContain("data-legend-entry");
    const handle = renderToStaticMarkup(
      <Legend scene={null} density={false} sizeGlyphs={["corner-handle"]} />,
    );
    expect(handle).toContain('data-legend-entry="corner-handle"');
    expect(handle).toContain("Pitch corner (drag it)");
    expect(handle).not.toContain('data-legend-entry="size-bound"');
    const both = renderToStaticMarkup(
      <Legend
        scene={null}
        density={false}
        extraGlyphs={["zone"]}
        answerGlyphs={["answer-key"]}
        sizeGlyphs={["size-bound", "corner-handle"]}
      />,
    );
    const order = [...both.matchAll(/data-legend-entry="([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["zone", "answer-key", "corner-handle", "size-bound"]);
    expect(both).toContain("Law 1 limit");
  });

  it("lists Measurement for the dimension glyph", () => {
    const html = renderToStaticMarkup(
      <Legend scene={null} density={false} sizeGlyphs={["dimension"]} />,
    );
    expect(html).toContain('data-legend-entry="dimension"');
    expect(html).toContain("Measurement");
  });
});
