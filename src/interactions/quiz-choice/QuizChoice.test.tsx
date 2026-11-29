// @vitest-environment node
// quiz-choice (05-UI-SPEC "quiz-choice"). The repo has no DOM test environment, so the state rules
// are pure functions tested here and each state is checked through its static HTML; clicks, focus
// and the live announcement in a real browser are the walker's (tests/oracles/quiz-choice.ts).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { QuizItem } from "../../schemas/lesson.ts";
import { QUIZ_CORRECT, QUIZ_INCORRECT } from "../../ui/lesson/QuizOption.tsx";
import QuizChoice, {
  CHECK_ANSWER,
  checkAnswer,
  INITIAL_QUIZ,
  optionState,
  PICK_FIRST,
  QuizChoiceView,
  type QuizState,
  quizAnnouncement,
  selectOption,
} from "./QuizChoice.tsx";

const item: QuizItem = {
  id: "q-chain-length",
  type: "choice",
  question: "How many City actions led to the goal?",
  options: [
    { id: "six", label: "Six actions" },
    { id: "ten", label: "Ten actions" },
    { id: "fifteen", label: "Fifteen actions" },
  ],
  answer: "ten",
  explanation: "Nine passes and the shot: ten actions in all.",
};

const noop = () => {};
const view = (state: QuizState) =>
  renderToStaticMarkup(<QuizChoiceView item={item} state={state} onSelect={noop} onCheck={noop} />);
const text = (html: string) => html.replace(/<[^>]+>/g, "");
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("quiz state", () => {
  it("shows the error on a check with nothing chosen, and calls nothing done", () => {
    const next = checkAnswer(INITIAL_QUIZ);
    expect(next.state.error).toBe(true);
    expect(next.state.checked).toBe(false);
    expect(next.done).toBe(false);
  });

  it("clears the error once an option is chosen", () => {
    const withError = checkAnswer(INITIAL_QUIZ).state;
    expect(selectOption(withError, "six")).toEqual({
      selected: "six",
      checked: false,
      error: false,
    });
  });

  it("is done exactly once: a second check changes nothing", () => {
    const first = checkAnswer(selectOption(INITIAL_QUIZ, "ten"));
    expect(first.done).toBe(true);
    expect(first.state.checked).toBe(true);
    const second = checkAnswer(first.state);
    expect(second.done).toBe(false);
    expect(second.state).toBe(first.state);
  });

  it("has no retry: choosing after the check changes nothing", () => {
    const checked = checkAnswer(selectOption(INITIAL_QUIZ, "six")).state;
    expect(selectOption(checked, "ten")).toBe(checked);
  });

  it("gives each option its look before and after the check", () => {
    const chosen = selectOption(INITIAL_QUIZ, "six");
    expect(item.options.map((o) => optionState(item, chosen, o.id))).toEqual([
      "selected",
      "idle",
      "idle",
    ]);
    const wrong = checkAnswer(chosen).state;
    expect(item.options.map((o) => optionState(item, wrong, o.id))).toEqual([
      "incorrect",
      "correct",
      "disabled",
    ]);
    const right = checkAnswer(selectOption(INITIAL_QUIZ, "ten")).state;
    expect(item.options.map((o) => optionState(item, right, o.id))).toEqual([
      "disabled",
      "correct",
      "disabled",
    ]);
  });

  it("announces Correct or Not quite with the right option and the explanation", () => {
    const right = checkAnswer(selectOption(INITIAL_QUIZ, "ten")).state;
    expect(quizAnnouncement(item, right)).toBe(`Correct. ${item.explanation}`);
    const wrong = checkAnswer(selectOption(INITIAL_QUIZ, "six")).state;
    expect(quizAnnouncement(item, wrong)).toBe(
      `Not quite — here is the answer. Ten actions. ${item.explanation}`,
    );
    expect(quizAnnouncement(item, INITIAL_QUIZ)).toBe("");
  });
});

describe("QuizChoiceView", () => {
  it("labels the radio group with the question and renders every option as a radio", () => {
    const html = view(INITIAL_QUIZ);
    const labelledBy = /role="radiogroup"[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(
      `<p id="${labelledBy}" class="font-semibold text-body text-ink">${item.question}</p>`,
    );
    expect(count(html, 'role="radio"')).toBe(3);
    expect(html).toContain("font-semibold text-body");
  });

  it("shows one primary Check answer before checking, and no error, panel or readout text", () => {
    const html = view(INITIAL_QUIZ);
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(new RegExp(`data-variant="primary"[^>]*>${CHECK_ANSWER}<`));
    expect(html).not.toContain(PICK_FIRST);
    expect(html).not.toContain("data-quiz-explanation");
    expect(html).toContain(
      '<p data-interaction-readout="true" aria-live="polite" class="sr-only"></p>',
    );
  });

  it("links the error line to the group with aria-describedby", () => {
    const html = view(checkAnswer(INITIAL_QUIZ).state);
    const describedBy = /role="radiogroup"[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(
      `<p id="${describedBy}" data-quiz-error="true" class="text-danger text-label">${PICK_FIRST}</p>`,
    );
  });

  it("after a right answer: Correct with icon and words, explanation panel, no Check answer", () => {
    const html = view(checkAnswer(selectOption(INITIAL_QUIZ, "ten")).state);
    expect(html).not.toContain(CHECK_ANSWER);
    expect(count(html, 'data-variant="primary"')).toBe(0);
    expect(html).toContain('data-answer="correct"');
    expect(html).not.toContain('data-answer="incorrect"');
    expect(text(html)).toContain(QUIZ_CORRECT);
    expect(html).toMatch(/data-answer="correct"[\s\S]*<svg/);
    expect(html).toMatch(/<div tabindex="-1" data-quiz-explanation="true"[^>]*>/);
    expect(html).toContain('data-surface="panel"');
    expect(html).toContain("rounded-md px-6 py-4");
    expect(text(html)).toContain(item.explanation);
    expect(html).toContain(`aria-live="polite" class="sr-only">Correct. ${item.explanation}</p>`);
  });

  it("after a wrong answer: Not quite on the pick, Correct on the answer, the rest disabled", () => {
    const html = view(checkAnswer(selectOption(INITIAL_QUIZ, "six")).state);
    expect(text(html)).toContain(QUIZ_INCORRECT);
    expect(text(html)).toContain(QUIZ_CORRECT);
    expect(html).toMatch(/data-quiz-option="six" data-answer="incorrect"/);
    expect(html).toMatch(/data-quiz-option="ten" data-answer="correct"/);
    expect(html).toMatch(/aria-disabled="true"[^>]*data-quiz-option="fifteen"/);
  });

  it("never draws two primary fills: Check answer is gone once the CTA may show", () => {
    for (const state of [
      INITIAL_QUIZ,
      checkAnswer(INITIAL_QUIZ).state,
      selectOption(INITIAL_QUIZ, "six"),
      checkAnswer(selectOption(INITIAL_QUIZ, "six")).state,
    ]) {
      expect(count(view(state), 'data-variant="primary"')).toBe(state.checked ? 0 : 1);
    }
  });
});

describe("QuizChoice", () => {
  it("renders the item named by props.itemId from quiz[]", () => {
    const html = renderToStaticMarkup(
      <QuizChoice
        props={{ itemId: "q-chain-length" }}
        stepId="lock-in-quiz"
        quiz={[item]}
        steps={[]}
        onDone={noop}
        headingId="step-heading-lock-in-quiz"
        visit={new Map()}
      />,
    );
    expect(html).toContain('data-quiz-choice="q-chain-length"');
  });

  it("throws for an item that is not in quiz[], so the slot shows its error panel", () => {
    expect(() =>
      renderToStaticMarkup(
        <QuizChoice
          props={{ itemId: "q-missing" }}
          stepId="s"
          quiz={[item]}
          steps={[]}
          onDone={noop}
          headingId="h"
          visit={new Map()}
        />,
      ),
    ).toThrow("Quiz item “q-missing” is not in quiz[]");
  });
});
