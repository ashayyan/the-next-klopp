// `tap-pitch` (06-UI-SPEC "tap-pitch", D-18, D-19, D-20, D-44): the learner answers by tapping a spot
// on the Pitch Standard. A tap (or click) places the "Your answer" ring in canonical metres, "Check
// answer" grades it with grade.ts and the reveal shows the answer glyph, the gap line and the gap in
// words. The reveal is a step the learner presses, never a timer, and the whole screen is a function
// of one driver value { answerState, tap, t } (ADR 0012 rule 1), written to the root as
// `data-tap-pitch` and `data-answer-state` for the walker oracle. No shake, no confetti, no score.
// The text version is TapPitchFallback.tsx, which shares the board, the panel and the task hook.
import {
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import {
  AnswerKeyGlyph,
  AnswerKeyZone,
  AnswerYoursGlyph,
  GapLine,
} from "../../pitch/glyphs/AnswerGlyphs.tsx";
import type { AnswerGlyphId } from "../../pitch/glyphs/answerRegistry.ts";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation, type Orientation, type Pt } from "../../pitch/view.ts";
import type { TapPitchItem } from "../../schemas/lesson.ts";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import { QUIZ_CORRECT, QUIZ_INCORRECT } from "../../ui/lesson/QuizOption.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import type { TapPitchProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { cellName, cellOf } from "./cells.ts";
import { attackOf, describeGap, gradeTap, type TapResult, toleranceOf } from "./grade.ts";

export const CHECK_ANSWER = "Check answer";
export const PICK_A_SPOT = "Pick a spot first.";
const PITCH_LENGTH = 105;
const PITCH_WIDTH = 68;

export type AnswerState = "empty" | "placed" | "checked";

/** The one value the screen is drawn from (ADR 0012 rule 1); the oracle reads it from the DOM. */
export interface TapDriver {
  answerState: AnswerState;
  tap: Pt | null;
  /** Scene time of the context frame in seconds; 0 when the item has no scene. */
  t: number;
}

/** The quiz item a step names; a missing or wrong-typed item is a content bug `quiz-ref` blocks. */
export function findTapItem(itemId: string, quiz: readonly { id: string; type: string }[]) {
  const item = quiz.find((q) => q.id === itemId);
  if (!item) throw new Error(`Quiz item “${itemId}” is not in quiz[]`);
  if (item.type !== "tap-pitch") {
    throw new Error(`Quiz item “${itemId}” is of type “${item.type}”, not “tap-pitch”`);
  }
  return item as TapPitchItem;
}

/** "Your team attacks towards the right." in the words of the orientation on screen (UI-SPEC grid). */
export function attackLine(attack: "plus-x" | "minus-x", orientation: Orientation): string {
  const forward = attack === "plus-x";
  const way =
    orientation === "vertical"
      ? forward
        ? "the top of the pitch"
        : "the bottom of the pitch"
      : forward
        ? "the right"
        : "the left";
  return `Your team attacks towards ${way}.`;
}

/** The text a learner reads after checking: the verdict, the gap and the explanation. */
export function feedbackLines(
  item: TapPitchItem,
  result: TapResult,
): { verdict: string; gap: string; explanation: string } {
  return {
    verdict: result.correct ? QUIZ_CORRECT : QUIZ_INCORRECT,
    gap: describeGap(result, item),
    explanation: item.explanation,
  };
}

interface TaskState {
  answerState: AnswerState;
  tap: Pt | null;
  result: TapResult | null;
  /** "Check answer" was pressed with nothing placed. */
  error: boolean;
}

const START: TaskState = { answerState: "empty", tap: null, result: null, error: false };

/** What both versions hold: the answer state, the graded result, the panel focus and `onDone`. */
export function useTapTask(item: TapPitchItem, onDone: () => void) {
  const [state, setState] = useState<TaskState>(START);
  const panelRef = useRef<HTMLDivElement>(null);
  const called = useRef(false);
  const checked = state.answerState === "checked";

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!checked || called.current) return;
    called.current = true;
    onDone();
  }, [checked, onDone]);

  useEffect(() => {
    if (checked) panelRef.current?.focus();
  }, [checked]);

  return {
    state,
    checked,
    panelRef,
    /** A tap, a click or a nudge: place or move the answer. After checking nothing changes. */
    place(p: Pt) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : { answerState: "placed", tap: p, result: null, error: false },
      );
    },
    /** "Check answer" on the main version. */
    check() {
      if (state.answerState === "checked") return;
      if (state.tap === null) {
        setState((s) => ({ ...s, error: true }));
        return;
      }
      const result = gradeTap(item, state.tap);
      setState({ answerState: "checked", tap: state.tap, result, error: false });
    },
    /** A graded answer from the text version. */
    submit(result: TapResult) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : { answerState: "checked", tap: result.at, result, error: false },
      );
    },
    /** "Check answer" on the text version with a list still empty. */
    fail() {
      setState((s) => (s.answerState === "checked" ? s : { ...s, error: true }));
    },
  };
}

const POINT_ANSWER = (item: TapPitchItem): Pt | null =>
  item.answer.kind === "point" ? { x: item.answer.x, y: item.answer.y } : null;

export interface TapBoardProps {
  item: TapPitchItem;
  state: TaskState;
  /** Tapping the pitch places the answer; absent on the text version's still board. */
  onPick?: (p: Pt) => void;
  /** The board has moved to this orientation; the parent needs it for the attack line. */
  onOrientation?: (o: Orientation) => void;
  children?: ReactNode;
}

/** The legend entries on screen: before checking "Your answer", after it the rest that are drawn. */
export function answerGlyphsOnScreen(state: TaskState): AnswerGlyphId[] {
  if (state.answerState !== "checked") return ["answer-yours"];
  return state.result?.correct
    ? ["answer-yours", "answer-key"]
    : ["answer-yours", "answer-key", "gap"];
}

/** The pitch with the answer notation on it. Nothing hints at the answer before checking. */
export function TapBoard({ item, state, onPick, onOrientation, children }: TapBoardProps) {
  const [stageRef, width] = useStageWidth(720);
  const orientation = autoOrientation(width);
  useEffect(() => onOrientation?.(orientation), [orientation, onOrientation]);
  const checked = state.answerState === "checked";
  const spot = POINT_ANSWER(item);
  return (
    <div
      ref={stageRef}
      data-tap-board=""
      className={`flex min-w-0 flex-col gap-2${onPick ? " [&_svg]:cursor-crosshair" : ""}`}
    >
      <Pitch
        title="Tap a spot to answer"
        orientation={orientation}
        length={PITCH_LENGTH}
        width={PITCH_WIDTH}
        onPitchClick={onPick}
      >
        {checked && item.answer.kind === "zone" ? (
          <AnswerKeyZone polygon={item.answer.polygon.map(([x, y]) => ({ x, y }))} />
        ) : null}
        {checked && state.tap && state.result && !state.result.correct ? (
          <GapLine from={state.tap} to={state.result.nearest} />
        ) : null}
        {checked && spot ? (
          <AnswerKeyGlyph at={spot} kind="reveal" toleranceM={toleranceOf(item)} />
        ) : null}
        {state.tap ? <AnswerYoursGlyph at={state.tap} variant="tap" /> : null}
        {children}
      </Pitch>
    </div>
  );
}

/** The feedback panel (Surface panel): the verdict with icon and words, the gap, the explanation. */
export function TapFeedback({
  item,
  result,
  panelRef,
}: {
  item: TapPitchItem;
  result: TapResult;
  panelRef: Ref<HTMLDivElement>;
}) {
  const lines = feedbackLines(item, result);
  return (
    <div ref={panelRef} tabIndex={-1} data-tap-feedback="" className="focus:outline-none">
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-6 py-4">
        <p data-quiz-feedback className="flex items-center gap-2 font-semibold text-label">
          {result.correct ? (
            <CheckIcon className="size-4 shrink-0" />
          ) : (
            <CrossIcon className="size-4 shrink-0" />
          )}
          <span>{lines.verdict}</span>
        </p>
        <p data-tap-gap="" className="text-body">
          {lines.gap}
        </p>
        <p className="max-w-prose text-body">{lines.explanation}</p>
      </Surface>
    </div>
  );
}

/** The text the polite region speaks after checking: the panel's lines in one sentence run. */
export function spokenFeedback(item: TapPitchItem, result: TapResult | null): string {
  if (!result) return "";
  const lines = feedbackLines(item, result);
  return `${lines.verdict}. ${lines.gap} ${lines.explanation}`;
}

/** The driver value written to the root: what the oracle and the screen both read. */
export function driverOf(state: TaskState, t: number): TapDriver {
  return { answerState: state.answerState, tap: state.tap, t };
}

export default function TapPitch({
  props,
  quiz,
  onDone,
}: InteractionComponentProps<TapPitchProps>) {
  const item = findTapItem(props.itemId, quiz);
  const task = useTapTask(item, onDone);
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const id = useId();
  const promptId = `${id}-prompt`;
  const errorId = `${id}-error`;
  const attack = attackOf(item);
  const driver = driverOf(task.state, 0);
  const readout = useMemo(
    () => (task.state.tap ? `Your answer: ${cellName(cellOf(task.state.tap, attack))}.` : ""),
    [task.state.tap, attack],
  );

  return (
    <div
      data-tap-pitch={JSON.stringify(driver)}
      data-answer-state={task.state.answerState}
      data-done={task.checked ? "true" : undefined}
      className="flex w-full min-w-0 max-w-180 flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <p id={promptId} className="font-semibold text-body text-ink">
          {item.question}
        </p>
        <p data-attack-line="" className="text-label text-ink-muted">
          {attackLine(attack, orientation)}
        </p>
      </div>
      <TapBoard item={item} state={task.state} onPick={task.place} onOrientation={setOrientation} />
      <p data-tap-readout="" role="status" aria-live="polite" className="min-h-6 text-label">
        {readout}
      </p>
      <SceneLegend scene={null} answerGlyphs={answerGlyphsOnScreen(task.state)} />
      {task.state.error ? (
        <p id={errorId} data-tap-error="" className="text-danger text-label">
          {PICK_A_SPOT}
        </p>
      ) : null}
      {task.checked ? null : (
        <Button
          variant="primary"
          onClick={task.check}
          aria-describedby={task.state.error ? errorId : undefined}
          className="self-start"
        >
          {CHECK_ANSWER}
        </Button>
      )}
      {task.checked && task.state.result ? (
        <TapFeedback item={item} result={task.state.result} panelRef={task.panelRef} />
      ) : null}
      <p data-interaction-readout="" aria-live="polite" className="sr-only">
        {spokenFeedback(item, task.state.result)}
      </p>
    </div>
  );
}
