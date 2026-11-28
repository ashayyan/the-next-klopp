// @vitest-environment node
// predict-then-reveal (05-UI-SPEC "predict-then-reveal"): lock in a guess on the predict screen,
// then see it next to what happened on the reveal screen. The state rules are pure functions; each
// screen state is checked through its static HTML (no DOM test environment). Taps on a pitch zone,
// focus and the live readout in a real browser are the walker's (tests/oracles/predict-then-reveal.ts).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LessonStep } from "../../schemas/lesson.ts";
import type { PredictPhaseProps } from "../schemas.ts";
import PredictFallback from "./PredictFallback.tsx";
import PredictThenReveal, {
  chooseGuess,
  findPredict,
  GUESS_CORRECT,
  GUESS_WRONG,
  guessKey,
  INITIAL_PREDICT,
  LOCK_IN,
  lockGuess,
  NO_GUESS,
  PICK_GUESS,
  type PredictState,
  PredictView,
  predictOptionState,
  RevealView,
  revealOutcome,
  YOUR_GUESS,
  zonePoints,
} from "./PredictThenReveal.tsx";

const predict: PredictPhaseProps = {
  phase: "predict",
  question: "Who takes the shot?",
  options: [
    { id: "sane", label: "Leroy Sané" },
    { id: "mendy", label: "Benjamin Mendy" },
    { id: "de-bruyne", label: "Kevin De Bruyne" },
  ],
  answer: "sane",
  revealText: "Mendy’s pass finds Sané, who shoots and scores.",
};
const onPitch: PredictPhaseProps = {
  ...predict,
  target: "pitch",
  options: [
    { id: "near", label: "Near post", zone: [94, 24, 105, 34] },
    { id: "far", label: "Far post", zone: [94, 34, 105, 44] },
  ],
  answer: "far",
};
const steps: LessonStep[] = [
  {
    id: "predict-the-shooter",
    stage: "predict",
    interaction: { id: "predict-then-reveal", props: predict },
    dataRefs: [],
  },
  {
    id: "reveal-the-shooter",
    stage: "reveal",
    interaction: {
      id: "predict-then-reveal",
      props: { phase: "reveal", from: "predict-the-shooter" },
    },
    dataRefs: [],
  },
];

const noop = () => {};
const text = (html: string) => html.replace(/<[^>]+>/g, "");
const count = (html: string, needle: string) => html.split(needle).length - 1;
const predictHtml = (state: PredictState, props = predict, pitch = false) =>
  renderToStaticMarkup(
    <PredictView props={props} state={state} onChoose={noop} onLock={noop} pitch={pitch} />,
  );
const locked = (id: string) => lockGuess(chooseGuess(INITIAL_PREDICT, id)).state;

describe("predict state", () => {
  it("shows the error when locking with nothing chosen and is not done", () => {
    const next = lockGuess(INITIAL_PREDICT);
    expect(next.state.error).toBe(true);
    expect(next.done).toBe(false);
  });

  it("locks a chosen guess once; nothing changes after that", () => {
    const first = lockGuess(chooseGuess(INITIAL_PREDICT, "mendy"));
    expect(first.done).toBe(true);
    expect(first.state).toEqual({ selected: "mendy", locked: true, error: false });
    expect(lockGuess(first.state).done).toBe(false);
    expect(chooseGuess(first.state, "sane")).toBe(first.state);
  });

  it("keeps the chosen marker after locking; the other options take the disabled look", () => {
    expect(predict.options.map((o) => predictOptionState(locked("mendy"), o.id))).toEqual([
      "disabled",
      "selected",
      "disabled",
    ]);
    const chosen = chooseGuess(INITIAL_PREDICT, "sane");
    expect(predict.options.map((o) => predictOptionState(chosen, o.id))).toEqual([
      "selected",
      "idle",
      "idle",
    ]);
  });

  it("stores the guess under the predict step id", () => {
    expect(guessKey("predict-the-shooter")).toBe("predict:predict-the-shooter");
  });
});

describe("predict screen", () => {
  it("shows the question as the group label, the options and one primary Lock in my guess", () => {
    const html = predictHtml(INITIAL_PREDICT);
    const labelledBy = /role="radiogroup"[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`<p id="${labelledBy}" class="font-semibold text-body text-ink">`);
    expect(count(html, 'role="radio"')).toBe(3);
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(new RegExp(`data-variant="primary"[^>]*>${LOCK_IN}<`));
    expect(text(html)).not.toContain(PICK_GUESS);
  });

  it("links Pick a guess first. to the group", () => {
    const html = predictHtml(lockGuess(INITIAL_PREDICT).state);
    const describedBy = /role="radiogroup"[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`<p id="${describedBy}"`);
    expect(text(html)).toContain(PICK_GUESS);
  });

  it("after locking: Your guess on the chosen option, no Lock in button, no right or wrong", () => {
    const html = predictHtml(locked("mendy"));
    expect(html).not.toContain(LOCK_IN);
    expect(count(html, 'data-variant="primary"')).toBe(0);
    expect(count(html, "data-your-guess")).toBe(1);
    expect(html).toMatch(/data-quiz-option="mendy"[\s\S]*?data-your-guess[^>]*>Your guess</);
    expect(text(html)).not.toContain(GUESS_CORRECT);
    expect(text(html)).not.toContain(GUESS_WRONG);
    expect(html).toContain(`aria-live="polite" class="sr-only">${YOUR_GUESS}: Benjamin Mendy.</p>`);
  });

  it("on a pitch target, draws one tappable zone per option above the list", () => {
    const html = predictHtml(INITIAL_PREDICT, onPitch, true);
    expect(html).toContain("data-pitch");
    expect(count(html, "data-zone-option=")).toBe(2);
    expect(html).toContain('data-zone-option="near"');
    expect(html).toContain('points="94,24 105,24 105,34 94,34"');
    expect(html.indexOf("data-pitch")).toBeLessThan(html.indexOf('role="radiogroup"'));
  });

  it("turns a zone into the four corners of its rectangle", () => {
    expect(zonePoints([1, 2, 3, 4])).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 4 },
      { x: 1, y: 4 },
    ]);
  });
});

describe("reveal screen", () => {
  it("finds the predict step named by from", () => {
    expect(findPredict(steps, "predict-the-shooter")).toEqual(predict);
    expect(findPredict(steps, "reveal-the-shooter")).toBeNull();
    expect(findPredict(steps, "nope")).toBeNull();
  });

  it("compares the guess with the answer", () => {
    expect(revealOutcome(predict, "sane")).toEqual({
      guess: "Leroy Sané",
      answer: "Leroy Sané",
      correct: true,
    });
    expect(revealOutcome(predict, "mendy").correct).toBe(false);
    expect(revealOutcome(predict, undefined)).toEqual({
      guess: null,
      answer: "Leroy Sané",
      correct: null,
    });
  });

  it("with a right guess: both rows, the check icon and Correct, then the reveal text", () => {
    const html = renderToStaticMarkup(<RevealView predict={predict} guess="sane" pitch={false} />);
    expect(text(html)).toContain("Your guess: Leroy Sané");
    expect(text(html)).toContain("What happened: Leroy Sané");
    expect(html).toMatch(/data-reveal-row="guess"[\s\S]*<svg[\s\S]*Correct/);
    expect(text(html)).toContain(predict.revealText);
    expect(html).toContain('data-guess="correct"');
    expect(html.indexOf("Your guess:")).toBeLessThan(html.indexOf("What happened:"));
    expect(html.indexOf("What happened:")).toBeLessThan(html.indexOf(predict.revealText));
  });

  it("with a wrong guess: the cross icon and Not quite", () => {
    const html = renderToStaticMarkup(<RevealView predict={predict} guess="mendy" pitch={false} />);
    expect(text(html)).toContain("Your guess: Benjamin Mendy");
    expect(text(html)).toContain(GUESS_WRONG);
    expect(html).toContain('data-guess="incorrect"');
  });

  it("with no guess: the answer row and the no-guess line", () => {
    const html = renderToStaticMarkup(
      <RevealView predict={predict} guess={undefined} pitch={false} />,
    );
    expect(text(html)).not.toContain("Your guess:");
    expect(text(html)).toContain("What happened: Leroy Sané");
    expect(text(html)).toContain(NO_GUESS);
    expect(NO_GUESS).toBe("You didn’t lock in a guess on the last screen.");
    expect(html).toContain('data-guess="none"');
  });

  it("on a pitch target, draws the answer zone with the draw-in motion", () => {
    const html = renderToStaticMarkup(<RevealView predict={onPitch} guess="near" pitch={true} />);
    expect(html).toContain("data-pitch");
    expect(html).toMatch(
      /data-reveal-zone="far"[^>]*class="[^"]*animate-\[draw-in_var\(--duration-draw\)/,
    );
    expect(html).toContain('points="94,34 105,34 105,44 94,44"');
  });

  it("reads the guess of the from step out of the visit memory", () => {
    const visit = new Map<string, unknown>([[guessKey("predict-the-shooter"), "mendy"]]);
    const html = renderToStaticMarkup(
      <PredictThenReveal
        props={{ phase: "reveal", from: "predict-the-shooter" }}
        stepId="reveal-the-shooter"
        quiz={[]}
        steps={steps}
        onDone={noop}
        headingId="step-heading-reveal-the-shooter"
        visit={visit}
      />,
    );
    expect(text(html)).toContain("Your guess: Benjamin Mendy");
  });
});

describe("the predict step opened again in the same visit", () => {
  it("starts locked with the guess from the visit memory", () => {
    const visit = new Map<string, unknown>([[guessKey("predict-the-shooter"), "de-bruyne"]]);
    const html = renderToStaticMarkup(
      <PredictThenReveal
        props={predict}
        stepId="predict-the-shooter"
        quiz={[]}
        steps={steps}
        onDone={noop}
        headingId="h"
        visit={visit}
      />,
    );
    expect(html).not.toContain(LOCK_IN);
    expect(html).toMatch(/data-quiz-option="de-bruyne"[\s\S]*?data-your-guess/);
  });
});

describe("text version", () => {
  const render = (props: PredictPhaseProps | { phase: "reveal"; from: string }) =>
    renderToStaticMarkup(
      <PredictFallback
        props={props}
        stepId={props.phase === "predict" ? "predict-the-shooter" : "reveal-the-shooter"}
        quiz={[]}
        steps={steps}
        onDone={noop}
        headingId="h"
        visit={new Map([[guessKey("predict-the-shooter"), "far"]])}
      />,
    );

  it("renders the predict phase as a radio list only, with no pitch", () => {
    const html = render(onPitch);
    expect(html).toContain('data-version="text"');
    expect(html).not.toContain("data-pitch");
    expect(count(html, 'role="radio"')).toBe(2);
  });

  it("writes the reveal out in text, with no pitch", () => {
    const html = render({ phase: "reveal", from: "predict-the-shooter" });
    expect(html).not.toContain("data-pitch");
    expect(text(html)).toContain("What happened:");
  });

  it("the main version draws the pitch for the same props", () => {
    const html = renderToStaticMarkup(
      <PredictThenReveal
        props={onPitch}
        stepId="predict-the-shooter"
        quiz={[]}
        steps={steps}
        onDone={noop}
        headingId="h"
        visit={new Map()}
      />,
    );
    expect(html).toContain('data-version="main"');
    expect(html).toContain("data-pitch");
  });
});
