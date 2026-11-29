// `predict-then-reveal` (05-UI-SPEC "Registered interactions"): one interaction over two screens.
// Predict: the question and options as QuizOption rows in a radio group (and, with `target:
// "pitch"`, a pitch whose zones pick an option on tap), the lock-in button, then the options lock
// and the chosen one says "Your guess"; no right or wrong yet. Reveal: "Your guess: …" and "What
// happened: …" with Correct or Not quite (icon and words), then the reveal text; on a pitch the
// answer zone draws in over --duration-draw (0 ms under reduced motion, the global rule). The guess
// lives in the lesson-visit memory only. The text version (PredictFallback) is the same screens
// without the pitch.
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useId, useLayoutEffect, useState } from "react";
import { ZoneGlyph, ZoneShape } from "../../pitch/glyphs/MarkGlyphs.tsx";
import { Pitch } from "../../pitch/Pitch.tsx";
import type { LessonStep } from "../../schemas/lesson.ts";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import {
  QuizOptionFace,
  type QuizOptionState,
  quizOptionClassName,
} from "../../ui/lesson/QuizOption.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { useAnswerTimer } from "../answerTimer.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import {
  type PitchZone,
  type PredictPhaseProps,
  type PredictThenRevealProps,
  predictPhaseProps,
} from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

/** The only mark a pitch target draws, so the legend names it (a pitch never shows without its key). */
const ZONE_GLYPH = ["zone"] as const;

export const LOCK_IN = "Lock in my guess";
export const PICK_GUESS = "Pick a guess first.";
export const YOUR_GUESS = "Your guess";
export const NO_GUESS = "You didn’t lock in a guess on the last screen.";
export const GUESS_CORRECT = "Correct";
export const GUESS_WRONG = "Not quite";

/** Where the predict step keeps its guess in the lesson-visit memory. */
export function guessKey(stepId: string): string {
  return `predict:${stepId}`;
}

export interface PredictState {
  selected: string | null;
  locked: boolean;
  /** The lock-in button was pressed with nothing chosen. */
  error: boolean;
}

export const INITIAL_PREDICT: PredictState = { selected: null, locked: false, error: false };

export function chooseGuess(state: PredictState, id: string): PredictState {
  if (state.locked) return state;
  return { selected: id, locked: false, error: false };
}

/** Locking with nothing chosen shows the error; `done` is true only on the first real lock. */
export function lockGuess(state: PredictState): { state: PredictState; done: boolean } {
  if (state.locked) return { state, done: false };
  if (state.selected === null) return { state: { ...state, error: true }, done: false };
  return { state: { ...state, locked: true, error: false }, done: true };
}

/** Before locking: the choosing looks. After: the guess keeps its marker, the rest are disabled. */
export function predictOptionState(state: PredictState, optionId: string): QuizOptionState {
  if (state.selected === optionId) return "selected";
  return state.locked ? "disabled" : "idle";
}

/** The four corners of a `[x0, y0, x1, y1]` zone, clockwise from the first corner. */
export function zonePoints([x0, y0, x1, y1]: PitchZone): { x: number; y: number }[] {
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

/** The predict settings of step `from`, or null when it is not a predict step of this interaction. */
export function findPredict(steps: readonly LessonStep[], from: string): PredictPhaseProps | null {
  const step = steps.find((s) => s.id === from);
  if (step?.interaction?.id !== "predict-then-reveal") return null;
  const parsed = predictPhaseProps.safeParse(step.interaction.props);
  return parsed.success ? parsed.data : null;
}

export interface RevealOutcome {
  /** The guess's label, or null when no guess was locked in this visit. */
  guess: string | null;
  answer: string;
  correct: boolean | null;
}

export function revealOutcome(predict: PredictPhaseProps, guess: unknown): RevealOutcome {
  const label = (id: unknown) => predict.options.find((o) => o.id === id)?.label ?? null;
  const answer = label(predict.answer) ?? predict.answer;
  const guessLabel = label(guess);
  if (guessLabel === null) return { guess: null, answer, correct: null };
  return { guess: guessLabel, answer, correct: guess === predict.answer };
}

export interface PredictViewProps {
  props: PredictPhaseProps;
  state: PredictState;
  onChoose: (id: string) => void;
  onLock: () => void;
  /** Draw the pitch with one tappable zone per option (main version, `target: "pitch"`). */
  pitch: boolean;
  version?: "main" | "text";
}

/** The predict screen in one state. */
export function PredictView({
  props,
  state,
  onChoose,
  onLock,
  pitch,
  version = "main",
}: PredictViewProps) {
  const id = useId();
  const questionId = `${id}-question`;
  const errorId = `${id}-error`;
  const guess = props.options.find((o) => o.id === state.selected);
  return (
    <div
      data-predict
      data-version={version}
      data-locked={state.locked ? "true" : "false"}
      className="flex w-full max-w-180 flex-col gap-4"
    >
      {pitch ? (
        <Pitch title="Tap a zone to pick your guess">
          {props.options.map((o) =>
            o.zone ? (
              // Pointer only: the radio list below is the keyboard and screen-reader path.
              // biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut to the radio of the same option
              <g
                key={o.id}
                data-zone-option={o.id}
                data-selected={state.selected === o.id ? "true" : undefined}
                className={state.locked ? undefined : "cursor-pointer"}
                onClick={state.locked ? undefined : () => onChoose(o.id)}
              >
                <ZoneGlyph points={zonePoints(o.zone)} label={o.label} />
              </g>
            ) : null,
          )}
        </Pitch>
      ) : null}
      {pitch ? <SceneLegend scene={null} extraGlyphs={ZONE_GLYPH} /> : null}
      <BaseRadioGroup
        aria-labelledby={questionId}
        aria-describedby={state.error ? errorId : undefined}
        value={state.selected}
        onValueChange={(value) => onChoose(String(value))}
        className="flex flex-col gap-2"
      >
        <p id={questionId} className="font-semibold text-body text-ink">
          {props.question}
        </p>
        {props.options.map((option) => {
          const look = predictOptionState(state, option.id);
          const isGuess = state.locked && state.selected === option.id;
          return (
            <BaseRadio.Root
              key={option.id}
              value={option.id}
              data-quiz-option={option.id}
              readOnly={isGuess || undefined}
              disabled={look === "disabled" || undefined}
              className={quizOptionClassName(look)}
            >
              <QuizOptionFace
                state={look}
                label={
                  isGuess ? (
                    <span className="flex flex-col">
                      <span>{option.label}</span>
                      <span data-your-guess className="font-semibold text-label">
                        {YOUR_GUESS}
                      </span>
                    </span>
                  ) : (
                    option.label
                  )
                }
              />
            </BaseRadio.Root>
          );
        })}
      </BaseRadioGroup>
      {state.error ? (
        <p id={errorId} data-predict-error className="text-danger text-label">
          {PICK_GUESS}
        </p>
      ) : null}
      {state.locked ? null : (
        <Button variant="primary" onClick={onLock} className="self-start">
          {LOCK_IN}
        </Button>
      )}
      <p data-interaction-readout aria-live="polite" className="sr-only">
        {state.locked && guess ? `${YOUR_GUESS}: ${guess.label}.` : ""}
      </p>
    </div>
  );
}

export interface RevealViewProps {
  predict: PredictPhaseProps;
  /** The option id locked in on the predict step this visit, if any. */
  guess: unknown;
  /** Draw the answer zone on a pitch (main version, `target: "pitch"`). */
  pitch: boolean;
  version?: "main" | "text";
}

/** The reveal screen: the guess next to what happened, then the reveal text. */
export function RevealView({ predict, guess, pitch, version = "main" }: RevealViewProps) {
  const outcome = revealOutcome(predict, guess);
  const answerZone = predict.options.find((o) => o.id === predict.answer)?.zone;
  const verdict = outcome.correct === null ? null : outcome.correct ? GUESS_CORRECT : GUESS_WRONG;
  const readout = [
    outcome.guess === null ? NO_GUESS : `${YOUR_GUESS}: ${outcome.guess}. ${verdict}.`,
    `What happened: ${outcome.answer}.`,
    predict.revealText,
  ].join(" ");
  return (
    <div
      data-reveal
      data-version={version}
      data-guess={outcome.correct === null ? "none" : outcome.correct ? "correct" : "incorrect"}
      className="flex w-full max-w-180 flex-col gap-4"
    >
      {pitch && answerZone ? (
        <Pitch title={`The answer zone: ${outcome.answer}`}>
          <g
            data-reveal-zone={predict.answer}
            className="animate-[draw-in_var(--duration-draw)_var(--ease-ui)_both]"
          >
            <ZoneShape points={zonePoints(answerZone)} />
          </g>
        </Pitch>
      ) : null}
      {pitch && answerZone ? <SceneLegend scene={null} extraGlyphs={ZONE_GLYPH} /> : null}
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-6 py-4">
        {outcome.guess === null ? null : (
          <p data-reveal-row="guess" className="flex flex-wrap items-center gap-2 text-body">
            {outcome.correct ? (
              <CheckIcon className="size-4 shrink-0" />
            ) : (
              <CrossIcon className="size-4 shrink-0" />
            )}
            <span>{`${YOUR_GUESS}: ${outcome.guess}`}</span>
            <span data-reveal-verdict className="font-semibold text-label">
              {verdict}
            </span>
          </p>
        )}
        <p data-reveal-row="answer" className="font-semibold text-body">
          {`What happened: ${outcome.answer}`}
        </p>
        {outcome.guess === null ? (
          <p data-reveal-no-guess className="text-ink-muted text-label">
            {NO_GUESS}
          </p>
        ) : null}
        <p className="max-w-prose text-body">{predict.revealText}</p>
      </Surface>
      <p data-interaction-readout aria-live="polite" className="sr-only">
        {readout}
      </p>
    </div>
  );
}

/** Both phases for one version: main draws the pitch for `target: "pitch"`, text never does. */
export function PredictThenRevealScreens({
  props,
  stepId,
  steps,
  onDone,
  onAnswer,
  visit,
  version,
}: InteractionComponentProps<PredictThenRevealProps> & { version: "main" | "text" }) {
  const elapsed = useAnswerTimer();
  // Back to the predict screen in the same visit: the guess is already locked.
  const [state, setState] = useState<PredictState>(() => {
    const stored = props.phase === "predict" ? visit.get(guessKey(stepId)) : undefined;
    return typeof stored === "string"
      ? { selected: stored, locked: true, error: false }
      : INITIAL_PREDICT;
  });
  const reveal = props.phase === "reveal";
  // The reveal screen is done once it shows.
  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (reveal) onDone();
  }, [reveal, onDone]);

  if (props.phase === "reveal") {
    const predict = findPredict(steps, props.from);
    // A broken `from` is a content bug the validator blocks; the slot shows its error panel.
    if (!predict) throw new Error(`Step “${props.from}” is not a predict step`);
    return (
      <RevealView
        predict={predict}
        guess={visit.get(guessKey(props.from))}
        pitch={version === "main" && predict.target === "pitch"}
        version={version}
      />
    );
  }
  return (
    <PredictView
      props={props}
      state={state}
      pitch={version === "main" && props.target === "pitch"}
      version={version}
      onChoose={(id) => setState((s) => chooseGuess(s, id))}
      onLock={() => {
        const next = lockGuess(state);
        setState(next.state);
        if (!next.done || next.state.selected === null) return;
        visit.set(guessKey(stepId), next.state.selected);
        // Recorded for the later per-skill view; nothing on screen says right or wrong yet.
        onAnswer?.({
          correct: next.state.selected === props.answer,
          choiceId: next.state.selected,
          ms: elapsed(),
        });
        onDone();
      }}
    />
  );
}

export default function PredictThenReveal(
  props: InteractionComponentProps<PredictThenRevealProps>,
) {
  return <PredictThenRevealScreens {...props} version="main" />;
}
