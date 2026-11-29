// `quiz-choice` (05-UI-SPEC "Registered interactions"): one item of the lesson's quiz[] as a radio
// group of QuizOption rows, "Check answer", then icon-plus-words feedback, the explanation panel
// (which takes focus) and a polite readout. Checking calls onDone, so the step CTA appears only after
// the answer and the screen never holds two primary buttons. No retry and no score in Phase 5.
// The component is its own text version: Base UI radios are keyboard and screen-reader complete.
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { type Ref, useEffect, useId, useRef, useState } from "react";
import type { ChoiceItem } from "../../schemas/lesson.ts";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import {
  QUIZ_CORRECT,
  QUIZ_INCORRECT,
  QuizOptionFace,
  type QuizOptionState,
  quizOptionClassName,
} from "../../ui/lesson/QuizOption.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { useAnswerTimer } from "../answerTimer.ts";
import type { QuizChoiceProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

export const CHECK_ANSWER = "Check answer";
/** Review mode only: reveals the answer and grades the card Again (D-26). */
export const SHOW_ANSWER = "Show the answer";
export const HERE_IS_THE_ANSWER = "Here is the answer.";
export const PICK_FIRST = "Pick an answer first.";

export interface QuizState {
  selected: string | null;
  checked: boolean;
  /** "Check answer" was pressed with nothing chosen. */
  error: boolean;
  /** Review mode: "Show the answer" was pressed, so `checked` is true and nothing was graded right or wrong. */
  shown?: boolean;
}

export const INITIAL_QUIZ: QuizState = { selected: null, checked: false, error: false };

/** Choosing an option clears the error; after checking nothing changes. */
export function selectOption(state: QuizState, id: string): QuizState {
  if (state.checked) return state;
  return { selected: id, checked: false, error: false };
}

/** Checking with nothing chosen shows the error; `done` is true only on the first real check. */
export function checkAnswer(state: QuizState): { state: QuizState; done: boolean } {
  if (state.checked) return { state, done: false };
  if (state.selected === null) return { state: { ...state, error: true }, done: false };
  return { state: { ...state, checked: true, error: false }, done: true };
}

/** Review mode: reveal the answer without a choice. `done` is true only the first time. */
export function showAnswer(state: QuizState): { state: QuizState; done: boolean } {
  if (state.checked) return { state, done: false };
  return { state: { ...state, checked: true, error: false, shown: true }, done: true };
}

/** The look of one option: choosing looks before the check, the revealed answer after it. */
export function optionState(item: ChoiceItem, state: QuizState, optionId: string): QuizOptionState {
  if (!state.checked) return state.selected === optionId ? "selected" : "idle";
  if (optionId === item.answer) return "correct";
  if (optionId === state.selected) return "incorrect";
  return "disabled";
}

/** The readout after checking: "Correct. {explanation}" or "Not quite — … {right option}. {explanation}". */
export function quizAnnouncement(item: ChoiceItem, state: QuizState): string {
  if (!state.checked) return "";
  if (state.shown) {
    const answer = item.options.find((o) => o.id === item.answer)?.label ?? "";
    return `${HERE_IS_THE_ANSWER} ${answer}. ${item.explanation}`;
  }
  if (state.selected === item.answer) return `${QUIZ_CORRECT}. ${item.explanation}`;
  const right = item.options.find((o) => o.id === item.answer)?.label ?? "";
  return `${QUIZ_INCORRECT}. ${right}. ${item.explanation}`;
}

export interface QuizChoiceViewProps {
  item: ChoiceItem;
  state: QuizState;
  onSelect: (id: string) => void;
  onCheck: () => void;
  /** The explanation panel, which takes focus after checking. */
  panelRef?: Ref<HTMLDivElement>;
  /** "review": the page owns the question heading, and "Show the answer" sits beside "Check answer". */
  mode?: "lesson" | "review";
  /** Review mode: the id of the question heading that names the radio group. */
  labelledBy?: string;
  onShow?: () => void;
}

/** The first line of the feedback panel in review mode: icon and words, or the neutral line. */
function ResultLine({ item, state }: { item: ChoiceItem; state: QuizState }) {
  if (state.shown) {
    return (
      <p data-quiz-result="shown" className="font-semibold text-body">
        {HERE_IS_THE_ANSWER}
      </p>
    );
  }
  const right = state.selected === item.answer;
  return (
    <p
      data-quiz-result={right ? "correct" : "incorrect"}
      className="flex items-center gap-2 font-semibold text-body"
    >
      {right ? <CheckIcon className="size-4" /> : <CrossIcon className="size-4" />}
      <span>{right ? QUIZ_CORRECT : QUIZ_INCORRECT}</span>
    </p>
  );
}

/** The quiz in one state; QuizChoice holds the state. */
export function QuizChoiceView({
  item,
  state,
  onSelect,
  onCheck,
  panelRef,
  mode = "lesson",
  labelledBy,
  onShow,
}: QuizChoiceViewProps) {
  const id = useId();
  const review = mode === "review";
  const questionId = review && labelledBy ? labelledBy : `${id}-question`;
  const errorId = `${id}-error`;
  return (
    <div data-quiz-choice={item.id} className="flex w-full max-w-180 flex-col gap-4">
      <BaseRadioGroup
        aria-labelledby={questionId}
        aria-describedby={state.error ? errorId : undefined}
        value={state.selected}
        onValueChange={(value) => onSelect(String(value))}
        className="flex flex-col gap-2"
      >
        {review ? null : (
          <p id={questionId} className="font-semibold text-body text-ink">
            {item.question}
          </p>
        )}
        {item.options.map((option) => {
          const look = optionState(item, state, option.id);
          // After "Show the answer" the right option is marked, but neither as right nor as wrong.
          const given = state.shown === true && look === "correct";
          const revealed = look === "correct" || look === "incorrect";
          return (
            <BaseRadio.Root
              key={option.id}
              value={option.id}
              data-quiz-option={option.id}
              data-answer={given ? "shown" : revealed ? look : undefined}
              readOnly={revealed || undefined}
              disabled={look === "disabled" || undefined}
              className={quizOptionClassName(look)}
            >
              <QuizOptionFace label={option.label} state={given ? "idle" : look} />
            </BaseRadio.Root>
          );
        })}
      </BaseRadioGroup>
      {state.error ? (
        <p id={errorId} data-quiz-error className="text-danger text-label">
          {PICK_FIRST}
        </p>
      ) : null}
      {state.checked ? null : review ? (
        <div className="flex flex-col gap-2 min-[480px]:flex-row">
          <Button variant="primary" onClick={onCheck} className="w-full min-[480px]:w-auto">
            {CHECK_ANSWER}
          </Button>
          <Button variant="quiet" onClick={onShow} className="w-full min-[480px]:w-auto">
            {SHOW_ANSWER}
          </Button>
        </div>
      ) : (
        <Button variant="primary" onClick={onCheck} className="self-start">
          {CHECK_ANSWER}
        </Button>
      )}
      {state.checked ? (
        <div ref={panelRef} tabIndex={-1} data-quiz-explanation className="focus:outline-none">
          <Surface level="panel" className="flex flex-col gap-2 rounded-md px-6 py-4">
            {review ? <ResultLine item={item} state={state} /> : null}
            <p className="max-w-prose text-body">{item.explanation}</p>
          </Surface>
        </div>
      ) : null}
      <p data-interaction-readout aria-live="polite" className="sr-only">
        {quizAnnouncement(item, state)}
      </p>
    </div>
  );
}

export default function QuizChoice({
  props,
  quiz,
  onDone,
  onAnswer,
  mode = "lesson",
  headingId,
}: InteractionComponentProps<QuizChoiceProps>) {
  const [state, setState] = useState<QuizState>(INITIAL_QUIZ);
  const elapsed = useAnswerTimer();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.checked) panelRef.current?.focus();
  }, [state.checked]);

  const item = quiz.find((q) => q.id === props.itemId);
  // An item missing from quiz[] is a content bug the validator blocks (`quiz-ref`); the slot's
  // error boundary turns this into "This activity didn’t load" with the step CTA.
  if (!item) throw new Error(`Quiz item “${props.itemId}” is not in quiz[]`);
  // A pitch item here is the same content bug, caught by `quiz-ref` before it ships.
  if (item.type !== "choice") {
    throw new Error(`Quiz item “${props.itemId}” is of type “${item.type}”, not “choice”`);
  }

  const review = mode === "review";
  return (
    <QuizChoiceView
      item={item}
      state={state}
      panelRef={panelRef}
      mode={mode}
      labelledBy={headingId}
      onShow={() => {
        const next = showAnswer(state);
        setState(next.state);
        if (next.done) onAnswer?.({ itemId: item.id, correct: false, shown: true, ms: elapsed() });
      }}
      onSelect={(id) => setState((s) => selectOption(s, id))}
      onCheck={() => {
        const next = checkAnswer(state);
        setState(next.state);
        if (next.done) {
          // The first real check: report it once, then the CTA appears (review mode: the page's
          // "Next card" appears instead, and onDone is not called).
          const chosen = next.state.selected;
          if (chosen !== null) {
            onAnswer?.({
              itemId: item.id,
              correct: chosen === item.answer,
              choiceId: chosen,
              ms: elapsed(),
            });
          }
          if (!review) onDone();
        }
      }}
    />
  );
}
