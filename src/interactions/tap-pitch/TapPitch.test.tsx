// @vitest-environment node
// tap-pitch (06-UI-SPEC "tap-pitch"). No DOM test environment here, so the screen is checked through
// its static HTML and the rules through pure functions. The real click, the arrow keys and the
// reveal are driven in a browser by the walker through tests/oracles/tap-pitch.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { QuizItem, TapPitchItem } from "../../schemas/lesson.ts";
import { tapPitchProps } from "../schemas.ts";
import { cellName, cellOf } from "./cells.ts";
import { gradeTap } from "./grade.ts";
import TapPitch, {
  answerGlyphsOnScreen,
  attackLine,
  boardCaption,
  CENTRE_SPOT,
  driverOf,
  feedbackLines,
  findTapItem,
  HANDLE_INSTRUCTIONS,
  PICK_A_SPOT,
  spokenFeedback,
  TapBoard,
  TapFeedback,
  UNPLACED_NAME,
} from "./TapPitch.tsx";
import TapPitchFallback, { PICK_AREA_AND_SIDE } from "./TapPitchFallback.tsx";

const item: TapPitchItem = {
  id: "q-mark",
  type: "tap-pitch",
  question: "Tap the penalty mark.",
  answer: { kind: "point", x: 94, y: 34, tolerance: 3 },
  explanation: "The mark is 11 metres from the goal line.",
};
const zoneItem: TapPitchItem = {
  ...item,
  id: "q-box",
  answer: {
    kind: "zone",
    polygon: [
      [88.5, 13.84],
      [105, 13.84],
      [105, 54.16],
      [88.5, 54.16],
    ],
  },
  zones: [
    {
      id: "right",
      label: "The right-hand box",
      polygon: [
        [88.5, 13.84],
        [105, 13.84],
        [105, 54.16],
        [88.5, 54.16],
      ],
    },
    {
      id: "left",
      label: "The left-hand box",
      polygon: [
        [0, 13.84],
        [16.5, 13.84],
        [16.5, 54.16],
        [0, 54.16],
      ],
    },
  ],
};
const quiz: readonly QuizItem[] = [item, zoneItem];

function render(which: "main" | "text", itemId = "q-mark"): string {
  const Component = which === "main" ? TapPitch : TapPitchFallback;
  return renderToStaticMarkup(
    <Component
      props={tapPitchProps.parse({ itemId })}
      stepId="s"
      quiz={quiz}
      steps={[]}
      onDone={() => {}}
      headingId="h"
      visit={new Map()}
    />,
  );
}

const checkedState = (tap: { x: number; y: number }, it: TapPitchItem) => {
  const result = gradeTap(it, tap);
  return { answerState: "checked" as const, tap, result, error: false };
};

describe("before any answer (main version)", () => {
  const html = render("main");

  it("names the handle as not placed yet, with the arrow-key hint", () => {
    expect(UNPLACED_NAME).toBe("Your answer, not placed yet. Use the arrow keys to move it.");
    expect(html).toContain(`aria-label="${UNPLACED_NAME}"`);
    expect(html).toContain(HANDLE_INSTRUCTIONS);
  });

  it("draws the unplaced handle as a dashed ring on the centre spot and nothing else", () => {
    expect(html).toContain('data-variant="unplaced"');
    expect(html).toContain('stroke-dasharray="3 3"');
    expect(html).toContain(`cx="${CENTRE_SPOT.x}"`);
    // The legend below the board has its own swatches; look at the board alone.
    const board = html.slice(html.indexOf("data-tap-board"), html.indexOf("data-legend"));
    expect(board).not.toContain('data-glyph="answer-key"');
    expect(board).not.toContain('data-glyph="gap"');
    expect(board).not.toContain('data-variant="tap"');
  });

  it("starts empty, with Check answer and no error, no feedback and no grid", () => {
    expect(html).toContain('data-answer-state="empty"');
    expect(html).toContain("Check answer");
    expect(html).not.toContain("data-tap-error");
    expect(html).not.toContain("data-tap-feedback");
    expect(html).not.toContain('data-layer="zones"');
  });

  it("puts the prompt and the attack direction above the pitch", () => {
    expect(html.indexOf("Tap the penalty mark.")).toBeLessThan(html.indexOf("data-tap-board"));
    expect(html).toContain("Your team attacks towards");
  });

  it("lists no answer notation in the legend before a tap or placement (ADR 0014)", () => {
    expect(html).not.toContain('data-legend-entry="answer-yours"');
    expect(html).not.toContain("The answer");
    expect(html).not.toContain("Gap to the answer");
    const empty = { answerState: "empty", tap: null, result: null, error: false } as const;
    expect(answerGlyphsOnScreen(empty)).toEqual([]);
  });

  it("lists Your answer once a spot is placed, and still not the answer", () => {
    const placed = {
      answerState: "placed",
      tap: { x: 40, y: 20 },
      result: null,
      error: false,
    } as const;
    expect(answerGlyphsOnScreen(placed)).toEqual(["answer-yours"]);
  });

  it("keeps the driver value on the root", () => {
    expect(html).toContain(
      `data-tap-pitch="${JSON.stringify(driverOf({ answerState: "empty", tap: null, result: null, error: false }, 0)).replaceAll('"', "&quot;")}"`,
    );
  });
});

describe("the board once checked", () => {
  const wrong = checkedState({ x: 86, y: 34 }, item);
  const right = checkedState({ x: 94, y: 34.5 }, item);
  const board = (state: ReturnType<typeof checkedState>, it: TapPitchItem) =>
    renderToStaticMarkup(<TapBoard item={it} state={state} handle={undefined} />);

  it("keeps the ring, draws the answer diamond with its tolerance and the gap line", () => {
    const html = board(wrong, item);
    expect(html).toContain('data-variant="tap"');
    expect(html).toContain('data-glyph="answer-key"');
    expect(html).toContain('data-part="tolerance"');
    expect(html).toContain('data-glyph="gap"');
    expect(html).not.toContain("data-answer-handle");
  });

  it("draws no gap line for a correct answer", () => {
    expect(board(right, item)).not.toContain('data-glyph="gap"');
    expect(answerGlyphsOnScreen(right)).toEqual(["answer-yours", "answer-key"]);
    expect(answerGlyphsOnScreen(wrong)).toEqual(["answer-yours", "answer-key", "gap"]);
  });

  it("draws a zone answer as a green-edged zone", () => {
    const html = board(checkedState({ x: 70, y: 30 }, zoneItem), zoneItem);
    expect(html).toContain('data-kind="zone"');
    expect(html).toContain('data-glyph="gap"');
  });

  it("never draws a highlight glyph beside the learner's ring", () => {
    expect(board(wrong, item)).not.toContain('data-glyph="highlight"');
  });
});

describe("the caption under the board (06-11)", () => {
  const wrong = checkedState({ x: 86, y: 34 }, item);
  const right = checkedState({ x: 94, y: 34.5 }, item);
  const empty = { answerState: "empty" as const, tap: null, result: null, error: false };

  it("is the gap line once checked, which is the line the feedback panel holds", () => {
    expect(boardCaption(item, right, null)).toBe("Within 3 m of the spot.");
    expect(boardCaption(item, wrong, null)).toBe(
      feedbackLines(item, gradeTap(item, { x: 86, y: 34 })).gap,
    );
  });

  it("is nothing for a plain pitch before checking, since nothing moves", () => {
    expect(boardCaption(item, empty, null)).toBeNull();
  });

  it("renders as one data-caption line under the board, and not at all when there is nothing to say", () => {
    const html = renderToStaticMarkup(<TapBoard item={item} state={right} handle={undefined} />);
    expect(html).toContain('data-caption=""');
    expect(html).toContain("Within 3 m of the spot.");
    // Before checking, a plain pitch has no caption line.
    expect(renderToStaticMarkup(<TapBoard item={item} state={empty} />)).not.toContain(
      "data-caption",
    );
  });
});

describe("feedback words", () => {
  it("opens with the verdict, then the gap, then the explanation", () => {
    const r = gradeTap(item, { x: 86, y: 34 });
    expect(feedbackLines(item, r)).toEqual({
      verdict: "Not quite — here is the answer",
      gap: "About 8 m short of the spot.",
      explanation: item.explanation,
    });
    expect(spokenFeedback(item, r)).toBe(
      "Not quite — here is the answer. About 8 m short of the spot. The mark is 11 metres from the goal line.",
    );
    expect(spokenFeedback(item, null)).toBe("");
  });

  it("renders the panel with an icon, the verdict and the gap", () => {
    const html = renderToStaticMarkup(
      <TapFeedback item={item} result={gradeTap(item, { x: 94, y: 34 })} panelRef={null} />,
    );
    expect(html).toContain("data-tap-feedback");
    expect(html).toContain("Correct");
    expect(html).toContain("Within 3 m of the spot.");
    expect(html).toContain("<svg");
  });
});

describe("the attack line", () => {
  it("names the way the team attacks in the words of the view", () => {
    expect(attackLine("plus-x", "horizontal")).toBe("Your team attacks towards the right.");
    expect(attackLine("minus-x", "horizontal")).toBe("Your team attacks towards the left.");
    expect(attackLine("plus-x", "vertical")).toBe(
      "Your team attacks towards the top of the pitch.",
    );
    expect(attackLine("minus-x", "vertical")).toBe(
      "Your team attacks towards the bottom of the pitch.",
    );
  });

  it("reads a tap as a named cell", () => {
    expect(cellName(cellOf({ x: 94, y: 34 }, "plus-x"))).toBe(
      "Opposition box area, right of centre",
    );
  });
});

describe("the text version", () => {
  it("shows two lists called Area along the pitch and Side, with no handle", () => {
    const html = render("text");
    expect(html).toContain("Area along the pitch");
    expect(html).toContain("Side");
    expect(html).toContain('data-version="text"');
    expect(html).not.toContain("data-answer-handle");
    expect(html).not.toContain("data-tap-error");
    expect(PICK_AREA_AND_SIDE).toBe("Pick an area and a side first.");
  });

  it("shows one radio list of the zone labels when the item names zones", () => {
    const html = render("text", "q-box");
    expect(html).toContain("The right-hand box");
    expect(html).toContain("The left-hand box");
    expect(html).not.toContain("Area along the pitch");
  });
});

describe("the main version error line", () => {
  it("has the words the UI-SPEC gives", () => {
    expect(PICK_A_SPOT).toBe("Pick a spot first.");
  });
});

describe("a bad item", () => {
  it("throws for a missing item and for an item of another type", () => {
    expect(() => findTapItem("q-ghost", quiz)).toThrow("is not in quiz[]");
    expect(() => findTapItem("q-choice", [{ id: "q-choice", type: "choice" }])).toThrow(
      "not “tap-pitch”",
    );
  });
});
