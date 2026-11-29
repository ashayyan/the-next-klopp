// @vitest-environment node
// The answer notation (06-07, D-46): one meaning per colour, shape carries the meaning too.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Legend } from "../legend/Legend.tsx";
import { Pitch } from "../Pitch.tsx";
import {
  AnswerKeyGlyph,
  AnswerKeyZone,
  AnswerYoursGlyph,
  CalloutGlyph,
  CalloutList,
  GapLine,
} from "./AnswerGlyphs.tsx";
import { ANSWER_GLYPH_IDS, ANSWER_GLYPHS, answerGlyphsFor } from "./answerRegistry.ts";
import { GLYPH_IDS } from "./registry.ts";

function onPitch(node: React.ReactNode): string {
  return renderToStaticMarkup(<Pitch title="test">{node}</Pitch>);
}

/** The markup of the `<g data-glyph="id" ...>` element and everything inside it. */
function glyphMarkup(markup: string, id: string): string {
  const start = markup.indexOf(`<g data-glyph="${id}"`);
  expect(start, `data-glyph="${id}" is drawn`).toBeGreaterThanOrEqual(0);
  const end = markup.indexOf("</g>", start);
  return markup.slice(start, end);
}

const FORBIDDEN = ["--accent", "--team-a", "--team-b", "--highlight", "--data-cat"];

describe("answer glyph colours (D-46, LRN-07)", () => {
  it("the key glyph uses --answer-key and no other hue", () => {
    const g = glyphMarkup(onPitch(<AnswerKeyGlyph at={{ x: 50, y: 30 }} />), "answer-key");
    expect(g).toContain("var(--answer-key)");
    expect(g).not.toContain("--answer-yours");
    for (const token of FORBIDDEN) expect(g).not.toContain(token);
  });

  it("the key zone uses --answer-key and no other hue", () => {
    const g = glyphMarkup(
      onPitch(
        <AnswerKeyZone
          polygon={[
            { x: 10, y: 10 },
            { x: 30, y: 10 },
            { x: 30, y: 30 },
          ]}
        />,
      ),
      "answer-key",
    );
    expect(g).toContain("var(--answer-key)");
    for (const token of FORBIDDEN) expect(g).not.toContain(token);
  });

  it("the yours glyph uses --answer-yours and no other hue, in every variant", () => {
    for (const variant of ["tap", "placed", "unplaced"] as const) {
      const g = glyphMarkup(
        onPitch(<AnswerYoursGlyph at={{ x: 50, y: 30 }} variant={variant} />),
        "answer-yours",
      );
      expect(g).toContain("var(--answer-yours)");
      expect(g).not.toContain("--answer-key");
      for (const token of FORBIDDEN) expect(g).not.toContain(token);
    }
  });
});

describe("answer glyph shapes (never colour alone)", () => {
  it("the key point is a polygon (a diamond), the yours glyph is a circle (a ring)", () => {
    const key = glyphMarkup(onPitch(<AnswerKeyGlyph at={{ x: 50, y: 30 }} />), "answer-key");
    const yours = glyphMarkup(onPitch(<AnswerYoursGlyph at={{ x: 50, y: 30 }} />), "answer-yours");
    expect(key).toContain("<polygon");
    expect(key).not.toContain("<circle");
    expect(yours).toContain("<circle");
    expect(yours).not.toContain("<polygon");
  });

  it("the key point is a filled diamond with four vertices and a surface outline", () => {
    const key = glyphMarkup(onPitch(<AnswerKeyGlyph at={{ x: 50, y: 30 }} />), "answer-key");
    const points = /points="([^"]+)"/.exec(key)?.[1]?.split(" ") ?? [];
    expect(points).toHaveLength(4);
    expect(key).toContain('fill="var(--answer-key)"');
    expect(key).toContain('stroke="var(--pitch-surface)"');
  });

  it("the tap ring is hollow with a centre cross; the placed ring is solid with no cross", () => {
    const tap = glyphMarkup(
      onPitch(<AnswerYoursGlyph at={{ x: 50, y: 30 }} variant="tap" />),
      "answer-yours",
    );
    const placed = glyphMarkup(
      onPitch(<AnswerYoursGlyph at={{ x: 50, y: 30 }} variant="placed" />),
      "answer-yours",
    );
    expect(tap).toContain('data-part="cross"');
    expect(tap).toContain('fill="none"');
    expect(tap).not.toContain("stroke-dasharray");
    expect(placed).not.toContain('data-part="cross"');
    expect(placed).not.toContain("stroke-dasharray");
  });

  it("the unplaced keyboard handle is dashed, so it never reads as an answer", () => {
    const unplaced = glyphMarkup(
      onPitch(<AnswerYoursGlyph at={{ x: 50, y: 30 }} variant="unplaced" />),
      "answer-yours",
    );
    expect(unplaced).toContain("stroke-dasharray");
  });

  it("a revealed key point also draws its dashed tolerance circle", () => {
    const key = glyphMarkup(
      onPitch(<AnswerKeyGlyph at={{ x: 50, y: 30 }} kind="reveal" toleranceM={4} />),
      "answer-key",
    );
    expect(key).toContain('data-part="tolerance"');
    expect(key).toContain("stroke-dasharray");
  });

  it("the key zone has a solid edge at 0.25 fill (a plain zone is dashed yellow)", () => {
    const zone = glyphMarkup(
      onPitch(
        <AnswerKeyZone
          polygon={[
            { x: 10, y: 10 },
            { x: 30, y: 10 },
            { x: 30, y: 30 },
          ]}
        />,
      ),
      "answer-key",
    );
    expect(zone).toContain('fill-opacity="0.25"');
    expect(zone).toContain('stroke-width="2"');
    expect(zone).not.toContain("stroke-dasharray");
  });
});

describe("gap line (D-46)", () => {
  const markup = onPitch(<GapLine from={{ x: 40, y: 30 }} to={{ x: 52, y: 34 }} />);
  const gap = glyphMarkup(markup, "gap");

  it("is a plain 1 px line in --answer-yours with no arrowhead or marker", () => {
    expect(gap).toContain("<line");
    expect(gap).toContain('stroke="var(--answer-yours)"');
    expect(gap).not.toContain("marker");
    expect(gap).not.toContain("arrowhead");
    expect(gap).not.toContain("<path");
    // 1 px in screen terms: strokeWidth is one pixel in user units, under every 2 px event line.
    const width = Number(/stroke-width="([^"]+)"/.exec(gap)?.[1]);
    expect(width).toBeGreaterThan(0);
    expect(width).toBeLessThan(1); // one pixel is under one metre at a pitch wider than 108 px
  });

  it("draws in over --duration-draw (instant under the global reduced-motion rule)", () => {
    expect(gap).toContain("draw-line_var(--duration-draw)");
    expect(gap).toContain("stroke-dasharray");
  });
});

describe("callouts (D-47)", () => {
  it("a balloon is 20 px with the label tokens, a 1 px leader and the number", () => {
    const markup = onPitch(<CalloutGlyph n={2} at={{ x: 40, y: 20 }} target={{ x: 45, y: 25 }} />);
    const g = glyphMarkup(markup, "callout");
    expect(g).toContain('fill="var(--label-bg)"');
    expect(g).toContain('stroke="var(--label-border)"');
    expect(g).toContain('stroke-width="1.5"');
    expect(g).toContain('data-part="leader"');
    expect(g).toContain(">2</text>");
    const r = Number(/<circle[^>]* r="([^"]+)"/.exec(g)?.[1]);
    const gapWidth = Number(
      /stroke-width="([^"]+)"/.exec(
        glyphMarkup(onPitch(<GapLine from={{ x: 0, y: 0 }} to={{ x: 1, y: 0 }} />), "gap"),
      )?.[1],
    );
    // The balloon radius is ten of the same pixel units the 1 px gap line is drawn in.
    expect(r / gapWidth).toBeCloseTo(10, 6);
    for (const token of FORBIDDEN) expect(g).not.toContain(token);
  });

  it("the list has one numbered item per callout, in order", () => {
    const html = renderToStaticMarkup(
      <CalloutList
        items={[
          { n: 1, text: "Number 1: about 3 m from the spot." },
          { n: 2, text: "Number 2: about 6 m from the spot." },
        ]}
      />,
    );
    expect(html).toContain("<ol");
    expect(html).toContain("data-callouts");
    expect(html.match(/<li /g)).toHaveLength(2);
    expect(html.indexOf("Number 1")).toBeLessThan(html.indexOf("Number 2"));
  });
});

describe("answer registry and legend (ADR 0014)", () => {
  it("holds exactly the four ids in legend order", () => {
    expect(ANSWER_GLYPH_IDS).toEqual(["answer-yours", "answer-key", "gap", "callout"]);
    expect(ANSWER_GLYPHS.map((g) => g.label)).toEqual([
      "Your answer",
      "The answer",
      "Gap to the answer",
      "Callout",
    ]);
  });

  it("never reuses a scene glyph id", () => {
    for (const id of ANSWER_GLYPH_IDS) expect(GLYPH_IDS as readonly string[]).not.toContain(id);
  });

  it("returns only the ids given, in registry order", () => {
    expect(answerGlyphsFor(["callout", "answer-yours"]).map((g) => g.id)).toEqual([
      "answer-yours",
      "callout",
    ]);
    expect(answerGlyphsFor([])).toEqual([]);
  });

  it("the legend lists an answer entry only when that glyph is drawn", () => {
    const before = renderToStaticMarkup(
      <Legend scene={null} density={false} answerGlyphs={["answer-yours"]} />,
    );
    expect(before).toContain('data-legend-entry="answer-yours"');
    expect(before).toContain("Your answer");
    for (const id of ["answer-key", "gap", "callout"]) {
      expect(before).not.toContain(`data-legend-entry="${id}"`);
    }
    const after = renderToStaticMarkup(
      <Legend
        scene={null}
        density={false}
        answerGlyphs={["callout", "gap", "answer-key", "answer-yours"]}
      />,
    );
    const order = [...after.matchAll(/data-legend-entry="([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["answer-yours", "answer-key", "gap", "callout"]);
    expect(after).toContain("Gap to the answer");
  });
});
