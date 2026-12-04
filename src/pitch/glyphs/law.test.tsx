// @vitest-environment node
// The Law and board notation (08-04, ADR 0023): offside-line and arm-zone in the law registry,
// start-ghost in the board registry. Token colours only, a legend word of their own, and a legend
// that lists each only when it is drawn.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ADR_0023_GLYPH_IDS } from "../legend/glyphIds.ts";
import { Legend } from "../legend/Legend.tsx";
import { Pitch } from "../Pitch.tsx";
import { ANSWER_GLYPHS } from "./answerRegistry.ts";
import { START_GHOST_DASH, StartGhostGlyph, StartGhostSwatch } from "./BoardGlyphs.tsx";
import { BOARD_GLYPH_IDS, BOARD_GLYPHS, boardGlyph, boardGlyphsFor } from "./boardRegistry.ts";
import {
  ARM_ZONE_DASH,
  ArmZoneShape,
  ArmZoneSwatch,
  BallPlayedGlyph,
  BallPlayedSwatch,
  LeadingPartGlyph,
  LeadingPartSwatch,
  OFFSIDE_LINE_DASH,
  OffsideAttackerGlyph,
  OffsideAttackerSwatch,
  OffsideLineGlyph,
  OffsideLineSwatch,
} from "./LawGlyphs.tsx";
import { LAW_GLYPH_IDS, LAW_GLYPHS, lawGlyph, lawGlyphsFor } from "./lawRegistry.ts";
import { GLYPH_IDS, GLYPHS } from "./registry.ts";
import { SIZE_GLYPHS } from "./sizeRegistry.ts";

function onPitch(node: React.ReactNode, orientation: "horizontal" | "vertical" = "horizontal") {
  return renderToStaticMarkup(
    <Pitch title="test" orientation={orientation}>
      {node}
    </Pitch>,
  );
}

/** The markup of the `<g data-glyph="id" ...>` element and everything inside it. */
function glyphMarkup(markup: string, id: string): string {
  const start = markup.indexOf(`<g data-glyph="${id}"`);
  expect(start, `data-glyph="${id}" is drawn`).toBeGreaterThanOrEqual(0);
  return markup.slice(start, markup.indexOf("</g>", start));
}

// The two goalkeeper entries share one templated label (the team name tells them apart), so the scene
// labels are compared as a set.
const ALL_LABELS = [
  ...new Set(GLYPHS.map((g) => g.label)),
  ...ANSWER_GLYPHS.map((g) => g.label),
  ...SIZE_GLYPHS.map((g) => g.label),
  ...LAW_GLYPHS.map((g) => g.label),
  ...BOARD_GLYPHS.map((g) => g.label),
];
const ALL_IDS: string[] = [
  ...GLYPH_IDS,
  ...ANSWER_GLYPHS.map((g) => g.id),
  ...SIZE_GLYPHS.map((g) => g.id),
  ...LAW_GLYPHS.map((g) => g.id),
  ...BOARD_GLYPHS.map((g) => g.id),
];

describe("law and board registries (ADR 0023)", () => {
  it("hold the three glyphs with their legend words, in legend order", () => {
    expect(LAW_GLYPH_IDS).toEqual([
      "offside-line",
      "arm-zone",
      "offside-attacker",
      "leading-part",
      "ball-played",
    ]);
    expect(LAW_GLYPHS.map((g) => g.label)).toEqual([
      "Offside line",
      "Arms and hands: never count",
      "Attacker the call is about",
      "Front of the body: head, body or feet",
      "Ball, where it is played",
    ]);
    expect(BOARD_GLYPH_IDS).toEqual(["start-ghost"]);
    expect(BOARD_GLYPHS.map((g) => g.label)).toEqual(["Start spot"]);
  });

  it("give every glyph its own id and its own legend word across every registry", () => {
    expect(new Set(ALL_IDS).size).toBe(ALL_IDS.length);
    expect(new Set(ALL_LABELS).size).toBe(ALL_LABELS.length);
  });

  it("name the four ADR 0023 ids once each, all registered", () => {
    expect([...ADR_0023_GLYPH_IDS]).toEqual([
      "dimension",
      "offside-line",
      "arm-zone",
      "start-ghost",
    ]);
    for (const id of ADR_0023_GLYPH_IDS) expect(ALL_IDS.filter((x) => x === id)).toHaveLength(1);
  });

  it("return only the ids given, in registry order, and throw for an id they do not hold", () => {
    expect(lawGlyphsFor(["arm-zone", "offside-line"]).map((g) => g.id)).toEqual([
      "offside-line",
      "arm-zone",
    ]);
    expect(lawGlyphsFor(["ball-played", "offside-attacker"]).map((g) => g.id)).toEqual([
      "offside-attacker",
      "ball-played",
    ]);
    expect(lawGlyphsFor([])).toEqual([]);
    expect(boardGlyphsFor([])).toEqual([]);
    expect(() => lawGlyph("nonsense")).toThrow(/unknown law glyph id/);
    expect(() => boardGlyph("nonsense")).toThrow(/unknown board glyph id/);
  });

  it("draw a swatch each", () => {
    expect(renderToStaticMarkup(<OffsideLineSwatch />)).toContain('data-glyph="offside-line"');
    expect(renderToStaticMarkup(<ArmZoneSwatch />)).toContain('data-glyph="arm-zone"');
    expect(renderToStaticMarkup(<OffsideAttackerSwatch />)).toContain(
      'data-glyph="offside-attacker"',
    );
    expect(renderToStaticMarkup(<LeadingPartSwatch />)).toContain('data-glyph="leading-part"');
    expect(renderToStaticMarkup(<BallPlayedSwatch />)).toContain('data-glyph="ball-played"');
    expect(renderToStaticMarkup(<StartGhostSwatch />)).toContain('data-glyph="start-ghost"');
  });
});

describe("offside-line", () => {
  const markup = onPitch(<OffsideLineGlyph x={80} label="Offside line" />);
  const g = glyphMarkup(markup, "offside-line");

  it("is a 2 px dashed --pitch-line line from touchline to touchline", () => {
    const line = /<line [^>]*>/.exec(g)?.[0] ?? "";
    expect(line).toContain('x1="80"');
    expect(line).toContain('x2="80"');
    expect(line).toContain('y1="0"');
    expect(line).toContain('y2="68"');
    expect(line).toContain('stroke="var(--pitch-line)"');
    expect(line).toContain('stroke-width="2"');
    expect(line).toContain(`stroke-dasharray="${OFFSIDE_LINE_DASH}"`);
    expect(OFFSIDE_LINE_DASH).toBe("8 4");
  });

  it("carries the chip text it is given and uses token colours only", () => {
    expect(markup).toContain(">Offside line<");
    expect(markup).toContain('data-part="offside-line-label"');
    expect(g).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(g).not.toContain("--highlight");
  });

  it("draws no chip without a label, and keeps its line in a vertical pitch", () => {
    const bare = onPitch(<OffsideLineGlyph x={80} />, "vertical");
    expect(bare).not.toContain("offside-line-label");
    expect(bare).toContain('data-glyph="offside-line"');
  });
});

describe("arm-zone", () => {
  const g = glyphMarkup(
    onPitch(<ArmZoneShape from={{ x: 50, y: 30 }} to={{ x: 50.8, y: 30 }} thickness={0.3} />),
    "arm-zone",
  );

  it("is a 1.5 px dashed --ink-muted outline with no fill", () => {
    expect(g).toContain('stroke="var(--ink-muted)"');
    expect(g).toContain('stroke-width="1.5"');
    expect(g).toContain(`stroke-dasharray="${ARM_ZONE_DASH}"`);
    expect(g).toContain('fill="none"');
    expect(g).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });
});

describe("offside law glyphs (ADR 0037)", () => {
  it("draw the attacker as the one orange, with the front edge on the canonical x", () => {
    const markup = onPitch(<OffsideAttackerGlyph x={80} y={30} number={9} />);
    const g = glyphMarkup(markup, "offside-attacker");
    expect(g).toContain('fill="var(--accent)"');
    expect(g).toContain('stroke="var(--ball-ring)"');
    expect(g).toContain('stroke-width="2"');
    expect(g).toContain('fill="var(--accent-ink)"');
    expect(g).toContain(">9<");
    const cx = Number(/cx="([^"]+)"/.exec(g)?.[1]);
    const r = Number(/ r="([^"]+)"/.exec(g)?.[1]);
    expect(cx + r).toBeCloseTo(80, 6);
    expect(g).not.toContain("--ball-fill");
  });

  it("draw the leading-part line through the front edge in chalk ink", () => {
    const g = glyphMarkup(
      onPitch(
        <>
          <OffsideAttackerGlyph x={80} y={30} number={9} />
          <LeadingPartGlyph x={80} y={30} />
        </>,
      ),
      "leading-part",
    );
    expect(g).toContain('x1="80"');
    expect(g).toContain('x2="80"');
    expect(g).toContain('stroke="var(--ink)"');
    expect(g).toContain('stroke-width="2"');
    expect(g).not.toContain("--accent");
  });

  it("draw the played ball as a chalk ball, not the orange ball token", () => {
    const g = glyphMarkup(onPitch(<BallPlayedGlyph x={78} y={30} />), "ball-played");
    expect(g).toContain('fill="var(--pitch-surface)"');
    expect(g).toContain('stroke="var(--ink)"');
    expect(g).toContain('stroke-width="2"');
    expect(g).toContain('data-part="ball-played-centre"');
    expect(g).not.toContain("--accent");
    expect(g).not.toContain("--ball-fill");
  });

  it("keep the chalk glyphs upright in a vertical pitch", () => {
    const vertical = onPitch(<OffsideAttackerGlyph x={80} y={30} number={9} />, "vertical");
    expect(vertical).toContain('data-glyph="offside-attacker"');
    expect(vertical).toContain("rotate(90");
  });
});

describe("start-ghost", () => {
  const g = glyphMarkup(onPitch(<StartGhostGlyph at={{ x: 30, y: 20 }} />), "start-ghost");

  it("is a disc-sized 1.5 px dashed --ink-muted ring with no fill", () => {
    expect(g).toContain("<circle");
    expect(g).toContain('cx="30"');
    expect(g).toContain('cy="20"');
    expect(g).toContain('stroke="var(--ink-muted)"');
    expect(g).toContain('stroke-width="1.5"');
    expect(g).toContain(`stroke-dasharray="${START_GHOST_DASH}"`);
    expect(g).toContain('fill="none"');
  });

  it("is as big as a player disc: 22 px at 960 px wide", () => {
    // 111 m across 960 px: a disc of 22 px is 22 / (960 / 111) m, so the radius is half of that.
    const r = Number(/ r="([^"]+)"/.exec(g)?.[1]);
    expect(r).toBeCloseTo(11 / (960 / 111), 6);
  });
});

describe("legend", () => {
  it("lists the law and board entries only when drawn, after the size entries", () => {
    const none = renderToStaticMarkup(<Legend scene={null} density={false} />);
    expect(none).not.toContain("data-legend-entry");
    const all = renderToStaticMarkup(
      <Legend
        scene={null}
        density={false}
        sizeGlyphs={["dimension"]}
        lawGlyphs={["arm-zone", "offside-line", "ball-played", "offside-attacker"]}
        boardGlyphs={["start-ghost"]}
      />,
    );
    const order = [...all.matchAll(/data-legend-entry="([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual([
      "dimension",
      "offside-line",
      "arm-zone",
      "offside-attacker",
      "ball-played",
      "start-ghost",
    ]);
    for (const word of [
      "Measurement",
      "Offside line",
      "Arms and hands: never count",
      "Start spot",
    ]) {
      expect(all).toContain(word);
    }
    const one = renderToStaticMarkup(
      <Legend scene={null} density={false} lawGlyphs={["offside-line"]} />,
    );
    expect(one).not.toContain('data-legend-entry="arm-zone"');
  });
});
