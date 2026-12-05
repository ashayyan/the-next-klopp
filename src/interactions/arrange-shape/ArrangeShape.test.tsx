// @vitest-environment node
// arrange-shape (06-UI-SPEC "arrange-shape"). No DOM test environment here, so the screen is checked
// through its static HTML and the rules through pure functions. The real drag, the taps, the arrow
// keys and the reveal are driven in a browser by the walker (tests/oracles/arrange-shape.ts and
// tests/walker/pitch-answers.spec.ts).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ArrangeShapeItem, QuizItem } from "../../schemas/lesson.ts";
import { arrangeShapeProps } from "../schemas.ts";
import ArrangeShape, {
  answerGlyphsOnScreen,
  CHECK_SHAPE,
  clampToPitch,
  feedbackLines,
  findShapeItem,
  placedLine,
  ShapeBoard,
  ShapeFeedback,
  selectedLine,
  shapeScene,
  spokenFeedback,
} from "./ArrangeShape.tsx";
import ArrangeShapeFallback from "./ArrangeShapeFallback.tsx";
import {
  gradeShape,
  gradeShapeCells,
  gradeZones,
  startPositions,
  TEXT_VERSION_NOTE,
  zoneResultAsShape,
} from "./grade.ts";

const item: ArrangeShapeItem = {
  id: "q-back-four",
  type: "arrange-shape",
  question: "Drag the four defenders into a flat back four.",
  players: [
    { id: "lb", label: "3", x: 58, y: 12 },
    { id: "lcb", label: "5", x: 52, y: 31 },
    { id: "rcb", label: "4", x: 24, y: 47 },
    { id: "rb", label: "RB", x: 41, y: 60 },
  ],
  targets: [
    { x: 33, y: 11 },
    { x: 33, y: 27 },
    { x: 33, y: 41 },
    { x: 33, y: 57 },
  ],
  shapeLines: [
    ["lb", "lcb"],
    ["lcb", "rcb"],
    ["rcb", "rb"],
  ],
  explanation: "Four defenders stand side by side in a flat line across the pitch.",
};
const quiz: readonly QuizItem[] = [item];
const scene = shapeScene(item);

function render(which: "main" | "text"): string {
  const Component = which === "main" ? ArrangeShape : ArrangeShapeFallback;
  return renderToStaticMarkup(
    <Component
      props={arrangeShapeProps.parse({ itemId: "q-back-four" })}
      stepId="s"
      quiz={quiz}
      steps={[]}
      onDone={() => {}}
      headingId="h"
      visit={new Map()}
    />,
  );
}

/** The discs placed on their spots, plus an offset per player, graded in the main version. */
function checked(offsets: [number, number][]) {
  const by = Object.fromEntries(
    item.players.map((p, i) => {
      const t = item.targets[i] as { x: number; y: number };
      const [dx, dy] = offsets[i] ?? [0, 0];
      return [p.id, { x: t.x + dx, y: t.y + dy }];
    }),
  );
  return { by, result: gradeShape(item, by) };
}

const boardOf = (html: string) => html.slice(html.indexOf("data-shape-board"));

describe("before checking (main version)", () => {
  const html = render("main");

  it("names each disc handle by its player label and position", () => {
    for (const label of ["number 3", "number 5", "number 4"]) {
      expect(html).toContain(`Team A, ${label}, x`);
    }
    // A label that is not a shirt number is the disc text and the handle name.
    expect(html).toContain("Team A, RB, x 41.0 metres, y 60.0 metres");
    expect(html.match(/aria-roledescription="draggable player"/g)).toHaveLength(4);
  });

  it("draws no answer notation and no feedback before Check shape", () => {
    const board = html.slice(html.indexOf("data-shape-board"), html.indexOf("data-legend"));
    expect(board).not.toContain('data-glyph="answer-yours"');
    expect(board).not.toContain('data-glyph="answer-key"');
    expect(board).not.toContain('data-glyph="gap"');
    expect(board).not.toContain('data-glyph="callout"');
    expect(html).not.toContain("data-shape-feedback");
  });

  it("offers Check shape before any move and shows the live shape lines", () => {
    expect(CHECK_SHAPE).toBe("Check shape");
    expect(html).toContain("Check shape");
    expect(html).toContain('data-answer-state="start"');
    expect(html.match(/data-glyph="shape"/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it("puts the prompt and the attack direction above the pitch and lists the ring in the legend", () => {
    expect(html.indexOf("Drag the four defenders")).toBeLessThan(html.indexOf("data-shape-board"));
    expect(html).toContain("Your team attacks towards");
    expect(html).toContain("Highlighted");
    expect(html).not.toContain("The answer");
  });

  it("keeps a polite readout and the words of tap then tap", () => {
    expect(html).toContain("data-shape-readout");
    expect(selectedLine("5")).toBe("Number 5 selected. Tap the pitch to place it.");
    expect(placedLine("5", "Own third, left of centre")).toBe(
      "Number 5: Own third, left of centre.",
    );
  });
});

describe("the board once checked", () => {
  const board = (result: ReturnType<typeof gradeShape>, positions = startPositions(item)) =>
    renderToStaticMarkup(
      <ShapeBoard item={item} scene={scene} positions={positions} result={result} />,
    );

  it("draws a ring and a diamond per player and a gap line only for the players over tolerance", () => {
    const { by, result } = checked([
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 12],
    ]);
    const html = board(result, by);
    expect(html.match(/data-glyph="answer-yours"/g)).toHaveLength(4);
    expect(html.match(/data-glyph="answer-key"/g)).toHaveLength(4);
    expect(html.match(/data-glyph="gap"/g)).toHaveLength(1);
    expect(html).toContain('data-variant="placed"');
    expect(html).not.toContain("data-draggable");
  });

  it("draws no gap line and no callout for a correct shape", () => {
    const { by, result } = checked([
      [1, 0],
      [0, 1],
      [0, 0],
      [0, 2],
    ]);
    const html = board(result, by);
    expect(html).not.toContain('data-glyph="gap"');
    expect(html).not.toContain('data-glyph="callout"');
    expect(answerGlyphsOnScreen(result)).toEqual(["answer-yours", "answer-key"]);
  });

  it("draws one balloon for one miss and three for four misses, numbers only on the pitch", () => {
    const one = checked([
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 12],
    ]);
    expect(board(one.result, one.by).match(/data-callout="/g)).toHaveLength(1);
    const four = checked([
      [0, 5],
      [0, 7],
      [0, 9],
      [0, 8],
    ]);
    const html = board(four.result, four.by);
    expect(html.match(/data-callout="/g)).toHaveLength(3);
    // The words are in the list under the pitch, never on the pitch.
    expect(html).not.toContain("from the spot");
    expect(answerGlyphsOnScreen(four.result)).toEqual([
      "answer-yours",
      "answer-key",
      "gap",
      "callout",
    ]);
  });

  it("never draws the selection ring after checking", () => {
    const { by, result } = checked([
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 12],
    ]);
    const html = renderToStaticMarkup(
      <ShapeBoard item={item} scene={scene} positions={by} result={result} selected="lb" />,
    );
    expect(boardOf(html)).not.toContain('data-glyph="highlight"');
  });
});

describe("the selection ring", () => {
  it("is a dashed highlight on the picked disc, before checking, and never beside an answer ring", () => {
    const html = renderToStaticMarkup(
      <ShapeBoard
        item={item}
        scene={scene}
        positions={startPositions(item)}
        result={null}
        selected="lcb"
        draggable={{ onMove: () => {}, onSettle: () => {}, onTap: () => {}, onPick: () => {} }}
      />,
    );
    expect(html).toContain('data-glyph="highlight"');
    expect(html).not.toContain('data-glyph="answer-yours"');
  });
});

describe("feedback words", () => {
  it("opens with the verdict, then the count, then the explanation", () => {
    const { result } = checked([
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 12],
    ]);
    expect(feedbackLines(item, result)).toEqual({
      verdict: "Not quite — here is the answer",
      count: "3 of 4 players within 4 m of a spot.",
      note: null,
      explanation: item.explanation,
    });
    expect(spokenFeedback(item, result)).toBe(
      `Not quite — here is the answer. 3 of 4 players within 4 m of a spot. ${item.explanation}`,
    );
    expect(spokenFeedback(item, null)).toBe("");
  });

  it("renders the panel with the numbered list of callouts, at most three, in words", () => {
    const { result } = checked([
      [0, 5],
      [0, 7],
      [0, 9],
      [0, 8],
    ]);
    const html = renderToStaticMarkup(
      <ShapeFeedback item={item} result={result} panelRef={null} />,
    );
    expect(html).toContain("data-shape-feedback");
    expect(html.match(/data-callout-item=/g)).toHaveLength(3);
    expect(html).toContain("Number 4: about 9 m from the spot.");
    expect(html).toContain("data-callouts");
  });

  it("renders no list for a correct shape", () => {
    const { result } = checked([
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    const html = renderToStaticMarkup(
      <ShapeFeedback item={item} result={result} panelRef={null} />,
    );
    expect(html).toContain("Correct");
    expect(html).not.toContain("data-callouts");
  });

  it("adds the text-version note only to a text-version result", () => {
    const text = gradeShapeCells(item, {});
    expect(feedbackLines(item, text).note).toBe(TEXT_VERSION_NOTE);
    expect(TEXT_VERSION_NOTE).toBe(
      "In the text version, a grid cell counts if the spot is inside it.",
    );
    expect(
      feedbackLines(
        item,
        checked([
          [0, 0],
          [0, 0],
          [0, 0],
          [0, 0],
        ]).result,
      ).note,
    ).toBeNull();
  });
});

describe("the text version", () => {
  const html = render("text");

  it("shows one grid-cell list per player in a table and no handle", () => {
    expect(html).toContain('data-version="text"');
    expect(html).toContain("Player");
    expect(html).toContain("Grid cell");
    expect(html).toContain("3, grid cell");
    expect(html).toContain("RB, grid cell");
    expect(html.match(/data-shape-row=/g)).toHaveLength(4);
    expect(html).not.toContain("data-draggable");
    expect(html).toContain("Check shape");
  });
});

describe("the text version of a zone item (08.1-15)", () => {
  const zoneItem: ArrangeShapeItem = {
    id: "q-zones",
    type: "arrange-shape",
    question: "Drag each player into the zone his position plays in.",
    players: [
      { id: "gk", label: "1", x: 55, y: 30, zone: "goalkeeper" },
      { id: "lcb", label: "2", x: 58, y: 12, zone: "centre-back" },
      { id: "rcb", label: "3", x: 62, y: 46, zone: "centre-back" },
      { id: "lb", label: "4", x: 55, y: 62, zone: "full-back-left" },
    ],
    targets: [
      { x: 9, y: 34 },
      { x: 24, y: 26 },
      { x: 32, y: 34 },
      { x: 29, y: 56 },
    ],
    zones: [
      {
        id: "goalkeeper",
        label: "Goalkeeper",
        polygon: [
          [2, 24],
          [16, 24],
          [16, 44],
          [2, 44],
        ],
      },
      {
        id: "centre-back",
        label: "Centre-back",
        polygon: [
          [18, 14],
          [38, 14],
          [38, 46],
          [18, 46],
        ],
      },
      {
        id: "full-back-left",
        label: "Full-back, left",
        polygon: [
          [18, 48],
          [40, 48],
          [40, 64],
          [18, 64],
        ],
      },
    ],
    explanation: "The goalkeeper guards the goal, the two centre-backs share the middle.",
  };

  const html = renderToStaticMarkup(
    <ArrangeShapeFallback
      props={arrangeShapeProps.parse({ itemId: "q-zones" })}
      stepId="s"
      quiz={[zoneItem]}
      steps={[]}
      onDone={() => {}}
      headingId="h"
      visit={new Map()}
    />,
  );

  it("shows one row per player with a zone list and no grid-cell list", () => {
    expect(html).toContain('data-version="text"');
    expect(html.match(/data-shape-row=/g)).toHaveLength(4);
    expect(html).toContain("Zone");
    expect(html).not.toContain("grid cell");
    expect(html).not.toContain("Grid cell");
    expect(html).not.toContain("data-draggable");
    expect(html).toContain("Check shape");
  });

  it("names the rows by the player labels so a numbered squad reads Number 1 to Number 11", () => {
    const rows = html.match(/<th scope="row"[^>]*>([^<]+)<\/th>/g) ?? [];
    expect(rows).toHaveLength(4);
    expect(rows.map((row) => row.replace(/<[^>]+>/g, ""))).toEqual(["1", "2", "3", "4"]);
  });

  it("keeps the grid-cell note off a zone grade", () => {
    const by = Object.fromEntries(
      zoneItem.players.map((p) => {
        const zone = zoneItem.zones?.find((z) => z.id === p.zone);
        const xs = zone?.polygon.map(([x]) => x) ?? [0];
        const ys = zone?.polygon.map(([, y]) => y) ?? [0];
        return [
          p.id,
          {
            x: xs.reduce((a, b) => a + b, 0) / xs.length,
            y: ys.reduce((a, b) => a + b, 0) / ys.length,
          },
        ];
      }),
    );
    const adapted = zoneResultAsShape(zoneItem, gradeZones(zoneItem, by));
    expect(adapted.correct).toBe(true);
    expect(adapted.text).toBe(false);
    expect(feedbackLines(zoneItem, adapted).note).toBeNull();
    expect(feedbackLines(zoneItem, adapted).count).toBe("4 of 4 players in their zone");
  });
});

describe("helpers", () => {
  it("keeps a dropped disc on the pitch", () => {
    expect(clampToPitch({ x: -3, y: 70 })).toEqual({ x: 0, y: 68 });
    expect(clampToPitch({ x: 52.46, y: 34.04 })).toEqual({ x: 52.5, y: 34 });
  });

  it("builds a board scene with one shape annotation per shape line", () => {
    expect(scene.entities).toHaveLength(4);
    expect(scene.annotations.map((a) => a.type)).toEqual(["shape", "shape", "shape"]);
    expect(scene.entities.find((e) => e.id === "lb")?.number).toBe(3);
    expect(scene.entities.find((e) => e.id === "rb")?.label).toBe("RB");
  });

  it("throws for a missing item and for an item of another type", () => {
    expect(() => findShapeItem("q-ghost", quiz)).toThrow("is not in quiz[]");
    expect(() => findShapeItem("q-choice", [{ id: "q-choice", type: "choice" }])).toThrow(
      "not “arrange-shape”",
    );
  });
});
