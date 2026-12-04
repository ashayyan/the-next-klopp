// The Section drawing of the Pitch Standard (Phase 11, RB-08; DESIGN.md §4 "Drawing the pitch in
// Section"): the 5 m dot grid, measure mode with dimension lines in metres, the coordinate read-out,
// team B as an unfilled chalk ring and the ball as the only orange on the pitch. Meanings unchanged:
// every legend label is the one learners already know.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BallShape } from "./glyphs/BallGlyph.tsx";
import { BallPlayedGlyph } from "./glyphs/LawGlyphs.tsx";
import { PlayerShape } from "./glyphs/PlayerGlyph.tsx";
import { GLYPHS } from "./glyphs/registry.ts";
import { formatMetres, GRID_STEP_M, gridPoints, MEASURE_RUNOFF, Pitch } from "./Pitch.tsx";
import { movedMetres, PitchReadout } from "./PitchReadout.tsx";

describe("the 5 m dot grid", () => {
  it("puts a dot every 5 m strictly inside a 105 by 68 field", () => {
    const pts = gridPoints(105, 68);
    expect(GRID_STEP_M).toBe(5);
    expect(pts).toHaveLength(20 * 13);
    expect(pts[0]).toEqual({ x: 5, y: 5 });
    expect(pts.every((p) => p.x > 0 && p.x < 105 && p.y > 0 && p.y < 68)).toBe(true);
    expect(pts.every((p) => p.x % 5 === 0 && p.y % 5 === 0)).toBe(true);
  });

  it("draws on the bottom layer in the hairline token, under every glyph, and can be hidden", () => {
    const html = renderToStaticMarkup(<Pitch title="t" />);
    const bottom = html.slice(0, html.indexOf("</svg>"));
    expect(bottom).toContain('data-layer="dot-grid"');
    expect(bottom).toContain("fill:var(--label-border)");
    expect(html.split('data-layer="dot-grid"')).toHaveLength(2);
    expect(renderToStaticMarkup(<Pitch title="t" grid={false} />)).not.toContain("dot-grid");
  });
});

describe("measure mode", () => {
  it("dimensions the length and width in metres, mono, in a widened run-off", () => {
    const html = renderToStaticMarkup(<Pitch title="t" measure />);
    expect(html).toContain('data-marking="dimension-length"');
    expect(html).toContain('data-marking="dimension-width"');
    expect(html).toContain(">105.0<");
    expect(html).toContain(">68.0<");
    expect(html).toContain("font-family:var(--font-mono)");
    for (const tick of ["16.5", "52.5", "88.5"]) expect(html).toContain(`data-tick="${tick}"`);
    // The stage grows by the measure run-off on each side: 105 + 2 x 8 by 68 + 2 x 8.
    const box = /viewBox="([^"]+)"/.exec(html)?.[1]?.split(" ").map(Number);
    expect(box?.[2]).toBeCloseTo(105 + 2 * MEASURE_RUNOFF);
    expect(box?.[3]).toBeCloseTo(68 + 2 * MEASURE_RUNOFF);
  });

  it("is off by default and keeps the 3 m run-off", () => {
    const html = renderToStaticMarkup(<Pitch title="t" />);
    expect(html).not.toContain("dimension-length");
    const box = /viewBox="([^"]+)"/.exec(html)?.[1]?.split(" ").map(Number);
    expect(box?.[2]).toBeCloseTo(111);
  });

  it("formats metres to 0.1", () => {
    expect(formatMetres(105)).toBe("105.0");
    expect(formatMetres(9.15)).toBe("9.2");
  });
});

describe("the coordinate read-out", () => {
  it("names the player in mono capitals with its position, start and distance moved", () => {
    const html = renderToStaticMarkup(
      <PitchReadout rows={[{ name: "Stones", x: 52.5, y: 30, from: { x: 41.5, y: 30 } }]} />,
    );
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("font-mono");
    expect(html).toContain("uppercase");
    expect(html).toContain(">52.5, 30.0<");
    expect(html).toContain(">41.5, 30.0<");
    expect(html).toContain(">11.0 m<");
    expect(movedMetres({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});

describe("team identity and the one orange", () => {
  it("draws team B as an unfilled 2 px chalk ring and team A as a filled disc", () => {
    const b = renderToStaticMarkup(
      <svg>
        <title>t</title>
        <PlayerShape id="player-b" x={10} y={10} d={2} u={0.1} text="7" />
      </svg>,
    );
    expect(b).toContain('fill="var(--team-b-fill)"');
    expect(b).toContain('stroke="var(--team-b)"');
    expect(b).toContain('stroke-width="2"');
    const a = renderToStaticMarkup(
      <svg>
        <title>t</title>
        <PlayerShape id="player-a" x={10} y={10} d={2} u={0.1} text="7" />
      </svg>,
    );
    expect(a).toContain('fill="var(--team-a)"');
  });

  it("fills the ball with the ball token, the only orange on the pitch", () => {
    const ball = renderToStaticMarkup(
      <svg>
        <title>t</title>
        <BallShape x={1} y={1} d={1} />
      </svg>,
    );
    expect(ball).toContain('fill="var(--ball-fill)"');
    // No other pitch glyph may reach for the accent or the ball colour.
    const players = renderToStaticMarkup(
      <svg>
        <title>t</title>
        <PlayerShape id="goalkeeper-b" x={10} y={10} d={2} u={0.1} text="1" />
        <PlayerShape id="goalkeeper-a" x={10} y={10} d={2} u={0.1} text="1" />
      </svg>,
    );
    expect(players).not.toMatch(/accent|ball-fill/);
  });

  it("draws ball-played in chalk without the orange ball token", () => {
    const frame = renderToStaticMarkup(
      <Pitch title="t">
        <BallPlayedGlyph x={52.5} y={34} />
      </Pitch>,
    );
    const glyph = frame.slice(
      frame.indexOf('<g data-glyph="ball-played"'),
      frame.indexOf("</g>", frame.indexOf('<g data-glyph="ball-played"')),
    );
    expect(glyph).toContain('fill="var(--pitch-surface)"');
    expect(glyph).not.toContain("var(--ball-fill)");
    expect(glyph).not.toContain("var(--accent)");
  });

  it("keeps every legend label and meaning; only the drawing words changed", () => {
    const labels = GLYPHS.map((g) => g.label);
    expect(labels).toContain("Team B player — {team}");
    expect(labels).toContain("Ball");
    expect(GLYPHS.find((g) => g.id === "player-b")?.description).toBe(
      "Unfilled chalk ring with {disc-text}.",
    );
    expect(GLYPHS.find((g) => g.id === "ball")?.description).toContain("only orange");
  });
});
