// @vitest-environment node
// The answer notation (06-07, D-46): one meaning per colour, shape carries the meaning too.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pitch } from "../Pitch.tsx";
import { AnswerKeyGlyph, AnswerKeyZone, AnswerYoursGlyph } from "./AnswerGlyphs.tsx";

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
