// @vitest-environment node
// Review mode of the pitch interactions (06-13, 06-UI-SPEC "Review" items 4 to 6): the same component
// as in the lesson, without its own question line (the page's h2 holds it), with "Show the answer"
// beside the check button, and a neutral panel after "Show the answer". Static HTML only; the real
// pointer path is in tests/walker/review-pitch.spec.ts.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ArrangeShapeItem, QuizItem, TapPitchItem } from "../schemas/lesson.ts";
import ArrangeShape, {
  ShapeFeedback,
  spokenFeedback as shapeSpoken,
} from "./arrange-shape/ArrangeShape.tsx";
import ArrangeShapeFallback from "./arrange-shape/ArrangeShapeFallback.tsx";
import { gradeShape, startPositions } from "./arrange-shape/grade.ts";
import { HERE_IS_THE_ANSWER, SHOW_ANSWER } from "./reviewCopy.ts";
import { gradeTap } from "./tap-pitch/grade.ts";
import TapPitch, { TapFeedback, spokenFeedback as tapSpoken } from "./tap-pitch/TapPitch.tsx";
import TapPitchFallback from "./tap-pitch/TapPitchFallback.tsx";

const tap: TapPitchItem = {
  id: "q-mark",
  type: "tap-pitch",
  question: "Tap the penalty mark.",
  answer: { kind: "point", x: 94, y: 34, tolerance: 3 },
  explanation: "The mark is 11 metres from the goal line.",
};
const shape: ArrangeShapeItem = {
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
  explanation: "Four defenders stand side by side in a flat line across the pitch.",
};
const quiz: readonly QuizItem[] = [tap, shape];

function render(
  Component: typeof TapPitch | typeof ArrangeShape,
  props: Record<string, string>,
  mode?: "review",
): string {
  const Any = Component as unknown as (p: Record<string, unknown>) => ReactElement;
  return renderToStaticMarkup(
    <Any
      props={props}
      stepId="s"
      quiz={quiz}
      steps={[]}
      onDone={() => {}}
      headingId="h"
      visit={new Map()}
      mode={mode}
    />,
  );
}

const cases = [
  ["tap-pitch", TapPitch, { itemId: "q-mark" }, tap.question, "Check answer"],
  ["tap-pitch text version", TapPitchFallback, { itemId: "q-mark" }, tap.question, "Check answer"],
  ["arrange-shape", ArrangeShape, { itemId: "q-back-four" }, shape.question, "Check shape"],
  [
    "arrange-shape text version",
    ArrangeShapeFallback,
    { itemId: "q-back-four" },
    shape.question,
    "Check shape",
  ],
] as const;

describe.each(cases)("%s in review mode", (_name, Component, props, question, check) => {
  const review = render(Component as never, props, "review");
  const lesson = render(Component as never, props);

  it("leaves the question to the page's h2 and keeps it in a lesson step", () => {
    expect(review).not.toContain(question);
    expect(lesson).toContain(question);
  });

  it("shows the check button and the quiet Show the answer in one row, only in review", () => {
    expect(review).toContain(check);
    expect(review).toContain(SHOW_ANSWER);
    expect(review).toMatch(new RegExp(`data-variant="quiet"[^>]*>${SHOW_ANSWER}<`));
    expect(review).toContain("data-review-actions");
    expect(lesson).not.toContain(SHOW_ANSWER);
  });

  it("stacks the two buttons full width below 480 px and puts them in a row from there", () => {
    expect(review).toContain("flex-col");
    expect(review).toContain("min-[480px]:flex-row");
    expect(review).toContain("min-[480px]:w-auto");
  });
});

describe("the panel after Show the answer", () => {
  it("tap-pitch: the neutral line, no verdict, the gap of a placed spot and the explanation", () => {
    const result = gradeTap(tap, { x: 86, y: 34 });
    const html = renderToStaticMarkup(
      <TapFeedback item={tap} result={result} shown panelRef={null} />,
    );
    expect(html).toContain(HERE_IS_THE_ANSWER);
    expect(html).toContain('data-quiz-result="shown"');
    expect(html).not.toContain("data-quiz-feedback");
    expect(html).not.toContain("<svg");
    expect(html).toContain("data-tap-gap");
    expect(html).toContain(tap.explanation);
  });

  it("tap-pitch: with nothing placed there is no gap line, only the answer and the explanation", () => {
    const html = renderToStaticMarkup(
      <TapFeedback item={tap} result={null} shown panelRef={null} />,
    );
    expect(html).toContain(HERE_IS_THE_ANSWER);
    expect(html).not.toContain("data-tap-gap");
    expect(html).toContain(tap.explanation);
    expect(tapSpoken(tap, null, true)).toBe(`${HERE_IS_THE_ANSWER} ${tap.explanation}`);
  });

  it("arrange-shape: the neutral line replaces the verdict and the count stays", () => {
    const result = gradeShape(shape, startPositions(shape));
    const html = renderToStaticMarkup(
      <ShapeFeedback item={shape} result={result} shown panelRef={null} />,
    );
    expect(html).toContain(HERE_IS_THE_ANSWER);
    expect(html).not.toContain("data-quiz-feedback");
    expect(html).toContain("data-shape-count");
    expect(shapeSpoken(shape, result, true).startsWith(HERE_IS_THE_ANSWER)).toBe(true);
    expect(shapeSpoken(shape, result, true)).not.toMatch(/Correct|Not quite/);
  });
});
