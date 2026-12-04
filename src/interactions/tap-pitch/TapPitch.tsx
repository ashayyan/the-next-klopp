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
import { useDataRef } from "../../content/data.ts";
import { sceneSourceLine, useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { useLessonFrame } from "../../content/runtime/context.ts";
import { clampToRunoff, roundTenth } from "../../pitch/drag.ts";
import {
  AnswerKeyGlyph,
  AnswerKeyZone,
  AnswerYoursGlyph,
  GapLine,
} from "../../pitch/glyphs/AnswerGlyphs.tsx";
import type { AnswerGlyphId } from "../../pitch/glyphs/answerRegistry.ts";
import { discDiameter, unitsPerPx } from "../../pitch/glyphs/glyphSize.ts";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import { TouchDragAid } from "../../pitch/TouchDragAid.tsx";
import { useDraggableEntity } from "../../pitch/useDraggableEntity.ts";
import { autoOrientation, type Orientation, type Pt } from "../../pitch/view.ts";
import { contextCaption } from "../../scene/playback/caption.ts";
import { CaptionLine } from "../../scene/playback/SceneCaption.tsx";
import { parseScene } from "../../scene/validate.ts";
import type { TapPitchItem } from "../../schemas/lesson.ts";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import { QUIZ_CORRECT, QUIZ_INCORRECT } from "../../ui/lesson/QuizOption.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { useAnswerTimer } from "../answerTimer.ts";
import { ReviewButtons } from "../ReviewButtons.tsx";
import { HERE_IS_THE_ANSWER } from "../reviewCopy.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { TapPitchProps } from "../schemas.ts";
import type { AnswerReport, InteractionComponentProps } from "../types.ts";
import { cellName, cellOf } from "./cells.ts";
import { type ContextFrame, contextFrame } from "./context.ts";
import { attackOf, describeGap, gradeTap, type TapResult, toleranceOf } from "./grade.ts";

export const CHECK_ANSWER = "Check answer";
const PITCH_LENGTH_M = 105;
const PITCH_WIDTH_M = 68;
export const PICK_A_SPOT = "Pick a spot first.";
/** The accessible name of the keyboard handle before any answer exists (06-UI-SPEC item 3). */
export const UNPLACED_NAME = "Your answer, not placed yet. Use the arrow keys to move it.";
/** Read after the handle's name: the keyboard contract, announced and not guessed. */
export const HANDLE_INSTRUCTIONS =
  "Arrow keys move your answer 1 metre, or 5 metres with Shift. You can also tap or drag on the pitch.";
/** Where the unplaced handle sits: the centre spot. */
export const CENTRE_SPOT: Pt = { x: PITCH_LENGTH_M / 2, y: PITCH_WIDTH_M / 2 };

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
  /** Review mode: "Show the answer" was pressed, so nothing was graded right or wrong. */
  shown?: boolean;
}

const START: TaskState = {
  answerState: "empty",
  tap: null,
  result: null,
  error: false,
  shown: false,
};

/**
 * What both versions hold: the answer state, the graded result, the panel focus and `onDone`. In
 * review mode (`review`) the page owns "Next card", so `onDone` is never called.
 */
export function useTapTask(
  item: TapPitchItem,
  onDone: () => void,
  onAnswer?: (report: AnswerReport) => void,
  review = false,
) {
  const [state, setState] = useState<TaskState>(START);
  const elapsed = useAnswerTimer();
  const panelRef = useRef<HTMLDivElement>(null);
  const called = useRef(false);
  const checked = state.answerState === "checked";

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!checked || called.current) return;
    called.current = true;
    // The first check is the answer (D-41): the spot, or the cell centre in the text version.
    if (state.shown) {
      onAnswer?.({ itemId: item.id, correct: false, shown: true, ms: elapsed() });
    } else if (state.result) {
      onAnswer?.({
        itemId: item.id,
        correct: state.result.correct,
        errorM: state.result.errorM,
        tap: { x: state.result.at.x, y: state.result.at.y },
        ms: elapsed(),
      });
    }
    if (!review) onDone();
  }, [checked, onDone, onAnswer, review, state.result, state.shown, item.id, elapsed]);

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
          : { answerState: "placed", tap: p, result: null, error: false, shown: false },
      );
    },
    /** Back to not placed (Escape on a drag that began with no answer). After checking nothing changes. */
    clear() {
      setState((s) => (s.answerState === "checked" ? s : START));
    },
    /** "Check answer" on the main version. */
    check() {
      if (state.answerState === "checked") return;
      if (state.tap === null) {
        setState((s) => ({ ...s, error: true }));
        return;
      }
      const result = gradeTap(item, state.tap);
      setState({ answerState: "checked", tap: state.tap, result, error: false, shown: false });
    },
    /**
     * Review mode: reveal the answer. A spot the learner already placed keeps its gap line; with
     * nothing placed only the answer is drawn. Nothing is graded right or wrong.
     */
    show(result: TapResult | null = state.tap ? gradeTap(item, state.tap) : null) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : {
              answerState: "checked",
              tap: result ? result.at : s.tap,
              result,
              error: false,
              shown: true,
            },
      );
    },
    /** A graded answer from the text version. */
    submit(result: TapResult) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : { answerState: "checked", tap: result.at, result, error: false, shown: false },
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

/**
 * The context scene of an item, loaded by data ref and cut at `atEvent` (D-45). Null while it loads
 * and when it cannot be read: the plain pitch stays and the question still works.
 */
export function useContextFrame(item: TapPitchItem): ContextFrame | null {
  const state = useDataRef(item.scene);
  return useMemo(() => {
    if (state?.status !== "ready") return null;
    const parsed = parseScene(state.value);
    return parsed.ok ? contextFrame(parsed.scene, item.atEvent) : null;
  }, [state, item.atEvent]);
}

/**
 * The keyboard handle "Your answer": one focusable group on the pitch, named while unplaced as the
 * UI-SPEC says. Arrows move 1 m and Shift+arrow 5 m (the Phase 3 nudge); no other key acts, so there
 * is no single-character shortcut (WCAG 2.1.4). A pointer drag or tap on it places the answer too,
 * and its click does not bubble to the pitch, so one tap places once.
 */
function AnswerHandle({
  tap,
  onMove,
  onSettle,
  onClear,
  describedBy,
}: {
  tap: Pt | null;
  onMove: (p: Pt) => void;
  onSettle: (p: Pt) => void;
  onClear: () => void;
  describedBy?: string;
}) {
  const { view, length, width } = usePitch();
  const instructionsId = useId();
  const at = tap ?? CENTRE_SPOT;
  const u = unitsPerPx(view.pxPerMetre);
  // Whether there was an answer when the drag began: Escape then goes back to "not placed", not to the centre spot (WR-B05).
  const emptyAtStart = useRef(false);
  const binding = useDraggableEntity({
    position: at,
    view,
    pitch: { length, width },
    // The answer stays on the field: the pitch edge is as far as it goes.
    runoff: 0,
    onMove,
    onEnd: onSettle,
    onTap: onSettle,
    onDragChange: (start) => {
      if (start !== null) emptyAtStart.current = tap === null;
    },
    onCancel: (start) => (emptyAtStart.current ? onClear() : onMove(start)),
  });
  const d = discDiameter(view.pxPerMetre);
  const name = tap
    ? `Your answer, x ${tap.x.toFixed(1)} metres, y ${tap.y.toFixed(1)} metres`
    : UNPLACED_NAME;
  return (
    // A group, not a button: Enter and Space do nothing here, only arrows and Escape do.
    // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: a focus target that names itself and carries instructions, in an SVG
    // biome-ignore lint/a11y/useSemanticElements: SVG has no fieldset; the group is the focus target
    <g
      data-draggable=""
      data-answer-handle=""
      tabIndex={0}
      role="group"
      aria-roledescription="movable answer"
      aria-label={name}
      aria-describedby={describedBy ? `${instructionsId} ${describedBy}` : instructionsId}
      onKeyDown={binding.onKeyDown}
      onClick={(e) => e.stopPropagation()}
    >
      <desc id={instructionsId}>{HANDLE_INSTRUCTIONS}</desc>
      <circle
        data-focus-ring="inner"
        cx={at.x}
        cy={at.y}
        r={d / 2 + 2 * u}
        fill="none"
        stroke="var(--label-bg)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      <circle
        data-focus-ring="outer"
        cx={at.x}
        cy={at.y}
        r={d / 2 + 4 * u}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
      />
      <circle
        data-hit=""
        cx={at.x}
        cy={at.y}
        r={22 * u}
        fill="none"
        pointerEvents="all"
        style={{ cursor: binding.dragging ? "grabbing" : "grab", touchAction: "none" }}
        {...binding.hit}
      />
      {binding.lifted ? <TouchDragAid x={at.x} y={at.y} /> : null}
    </g>
  );
}

export interface TapBoardProps {
  item: TapPitchItem;
  state: TaskState;
  /** The context scene, paused, drawn under the answer notation; null for a plain pitch. */
  context?: ContextFrame | null;
  /** Tapping the pitch places the answer; absent on the text version's still board. */
  onPick?: (p: Pt) => void;
  /**
   * The keyboard handle (main version, before checking): `onMove` follows a drag or an arrow key,
   * `onSettle` is a drop, a settled run of arrows or a tap.
   */
  handle?: {
    onMove: (p: Pt) => void;
    onSettle: (p: Pt) => void;
    /** Escape on a drag that began with nothing placed: back to not placed. */
    onClear: () => void;
    describedBy?: string;
  };
  /** The board has moved to this orientation; the parent needs it for the attack line. */
  onOrientation?: (o: Orientation) => void;
  /**
   * The caption line under the pitch (D-45); on by default. The Watch Gym panel turns it off, since
   * its reveal panel already says the gap (08-08).
   */
  caption?: boolean;
}

/**
 * The legend entries on screen: nothing before a tap or placement (the unplaced handle is a dashed
 * outline, not an answer), then "Your answer", and after checking the rest that are drawn.
 */
export function answerGlyphsOnScreen(state: TaskState): AnswerGlyphId[] {
  if (state.answerState !== "checked") return state.tap ? ["answer-yours"] : [];
  if (!state.result) return state.tap ? ["answer-yours", "answer-key"] : ["answer-key"];
  return state.result.correct
    ? ["answer-yours", "answer-key"]
    : ["answer-yours", "answer-key", "gap"];
}

/** The pitch with the answer notation on it. Nothing hints at the answer before checking. */
export function TapBoard({
  item,
  state,
  context = null,
  onPick,
  handle,
  onOrientation,
  caption = true,
}: TapBoardProps) {
  const [stageRef, width] = useStageWidth(720);
  const orientation = autoOrientation(width);
  useEffect(() => onOrientation?.(orientation), [orientation, onOrientation]);
  const checked = state.answerState === "checked";
  const spot = POINT_ANSWER(item);
  const scene = context?.scene ?? null;
  // The Captions setting (D-43); on outside a lesson frame.
  const captions = useLessonFrame()?.captions ?? true;
  return (
    <div
      ref={stageRef}
      data-tap-board=""
      className={`flex min-w-0 flex-col gap-2${onPick ? " [&_svg]:cursor-crosshair" : ""}`}
    >
      <Pitch
        title={scene ? scene.label : "Tap a spot to answer"}
        desc={scene ? describeScene(scene) : undefined}
        orientation={orientation}
        length={PITCH_LENGTH_M}
        width={PITCH_WIDTH_M}
        interactive={Boolean(handle) && !checked}
        onPitchClick={onPick}
      >
        {context ? <SceneLayer scene={context.scene} t={context.t} mode="stepped" /> : null}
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
        {handle && !checked && !state.tap ? (
          <AnswerYoursGlyph at={CENTRE_SPOT} variant="unplaced" />
        ) : null}
        {handle && !checked ? <AnswerHandle tap={state.tap} {...handle} /> : null}
      </Pitch>
      {scene ? <p className="text-label text-ink-muted">{sceneSourceLine(scene)}</p> : null}
      {captions && caption ? <CaptionLine text={boardCaption(item, state, context)} /> : null}
    </div>
  );
}

/**
 * The caption under the pitch (D-45), a function of the same driver value as the screen: before
 * checking, the phase and the latest event of a paused context scene (none for a plain pitch, since
 * nothing moves); after checking, the gap line.
 */
export function boardCaption(
  item: TapPitchItem,
  state: TaskState,
  context: ContextFrame | null,
): string | null {
  if (state.answerState === "checked" && state.result) return describeGap(state.result, item);
  if (state.answerState === "checked") return null;
  return context ? contextCaption(context.scene, context.t, item.phases) : null;
}

/** The feedback panel (Surface panel): the verdict with icon and words, the gap, the explanation. */
export function TapFeedback({
  item,
  result,
  shown = false,
  panelRef,
}: {
  item: TapPitchItem;
  /** Null only after "Show the answer" with nothing placed. */
  result: TapResult | null;
  /** Review mode, "Show the answer": the neutral line replaces the verdict. */
  shown?: boolean;
  panelRef: Ref<HTMLDivElement>;
}) {
  const lines = result ? feedbackLines(item, result) : null;
  return (
    <div ref={panelRef} tabIndex={-1} data-tap-feedback="" className="focus:outline-none">
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-6 py-4">
        {shown ? (
          <p data-quiz-result="shown" className="font-semibold text-body">
            {HERE_IS_THE_ANSWER}
          </p>
        ) : result ? (
          <p data-quiz-feedback className="flex items-center gap-2 font-semibold text-label">
            {result.correct ? (
              <CheckIcon className="size-4 shrink-0" />
            ) : (
              <CrossIcon className="size-4 shrink-0" />
            )}
            <span>{lines?.verdict}</span>
          </p>
        ) : null}
        {lines ? (
          <p data-tap-gap="" className="text-body">
            {lines.gap}
          </p>
        ) : null}
        <p className="max-w-prose text-body">{item.explanation}</p>
      </Surface>
    </div>
  );
}

/** The text the polite region speaks after checking: the panel's lines in one sentence run. */
export function spokenFeedback(
  item: TapPitchItem,
  result: TapResult | null,
  shown = false,
): string {
  if (shown) {
    const gap = result ? ` ${feedbackLines(item, result).gap}` : "";
    return `${HERE_IS_THE_ANSWER}${gap} ${item.explanation}`;
  }
  if (!result) return "";
  const lines = feedbackLines(item, result);
  return `${lines.verdict}. ${lines.gap} ${lines.explanation}`;
}

/** The driver value written to the root: what the oracle and the screen both read. */
export function driverOf(state: TaskState, t: number): TapDriver {
  return { answerState: state.answerState, tap: state.tap, t };
}

/**
 * What a Start Here question (07-05) gets from the pitch in `placement` mode: whether a spot is
 * placed, whether the answer is revealed, the graded result, and the two ways to commit. The page
 * draws its own confidence row and feedback with these; the pitch draws no "Check answer" and no panel.
 */
export interface PlacementCtx {
  /** A spot (or an area and side of the text version) is chosen and nothing is committed yet. */
  placed: boolean;
  /** The answer is committed and revealed on the pitch. */
  checked: boolean;
  /** The graded result once committed; null after "Not sure yet". */
  result: TapResult | null;
  /** Grade the chosen spot and reveal the answer; `onAnswer` reports it once. */
  commit: () => void;
  /** "Not sure yet": reveal the answer without taking any spot as the learner's answer. */
  skip: () => void;
}

/** What the page draws under the pitch in placement mode. */
export type PlacementSlot = (ctx: PlacementCtx) => ReactNode;

export interface TapPitchPlacementProps {
  /** Only with `mode="placement"`. */
  placement?: PlacementSlot;
}

export default function TapPitch({
  props,
  quiz,
  onDone,
  onAnswer,
  mode = "lesson",
  placement,
}: InteractionComponentProps<TapPitchProps> & TapPitchPlacementProps) {
  const item = findTapItem(props.itemId, quiz);
  const review = mode === "review";
  // In placement mode the page owns the question and "Next question", as in review mode.
  const embedded = mode === "placement";
  const task = useTapTask(item, onDone, onAnswer, review || embedded);
  const context = useContextFrame(item);
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  // What the polite readout says: set when an answer settles (a tap, a drop, a run of arrows ends),
  // not on every arrow press, so a screen reader is not read each metre.
  const [said, setSaid] = useState("");
  const id = useId();
  const errorId = `${id}-error`;
  const attack = attackOf(item);
  const driver = driverOf(task.state, context?.t ?? 0);
  const settle = (raw: Pt) => {
    // After "Check answer" the answer is fixed: a click must not rewrite the readout (WR-B03).
    if (task.checked) return;
    // A click in the run-off or a float-noisy click lands on the field, rounded to 0.1 m, like a drag (WR-B04).
    const p = roundTenth(clampToRunoff(raw, { length: PITCH_LENGTH_M, width: PITCH_WIDTH_M }, 0));
    task.place(p);
    setSaid(`Your answer: ${cellName(cellOf(p, attack))}.`);
  };

  return (
    <div
      data-tap-pitch={JSON.stringify(driver)}
      data-answer-state={task.state.answerState}
      data-done={task.checked ? "true" : undefined}
      className="flex w-full min-w-0 max-w-180 flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        {review || embedded ? null : (
          <p className="font-semibold text-body text-ink">{item.question}</p>
        )}
        <p data-attack-line="" className="text-label text-ink-muted">
          {attackLine(attack, orientation)}
        </p>
      </div>
      <TapBoard
        item={item}
        state={task.state}
        context={context}
        onPick={task.checked ? undefined : settle}
        handle={{
          onMove: task.place,
          onSettle: settle,
          onClear: task.clear,
          describedBy: task.state.error ? errorId : undefined,
        }}
        onOrientation={setOrientation}
      />
      <p data-tap-readout="" role="status" aria-live="polite" className="min-h-6 text-label">
        {said}
      </p>
      <SceneLegend scene={context?.scene ?? null} answerGlyphs={answerGlyphsOnScreen(task.state)} />
      {task.state.error ? (
        <p id={errorId} data-tap-error="" className="text-danger text-label">
          {PICK_A_SPOT}
        </p>
      ) : null}
      {embedded ? (
        placement?.({
          placed: task.state.answerState === "placed",
          checked: task.checked,
          result: task.state.result,
          commit: task.check,
          // A spot the learner placed is not their answer when they are not sure: it is cleared first.
          skip: () => {
            task.clear();
            task.show(null);
          },
        })
      ) : task.checked ? null : review ? (
        <ReviewButtons
          checkLabel={CHECK_ANSWER}
          onCheck={task.check}
          onShow={() => task.show()}
          describedBy={task.state.error ? errorId : undefined}
        />
      ) : (
        <Button
          variant="primary"
          onClick={task.check}
          aria-describedby={task.state.error ? errorId : undefined}
          className="self-start"
        >
          {CHECK_ANSWER}
        </Button>
      )}
      {task.checked && !embedded ? (
        <TapFeedback
          item={item}
          result={task.state.result}
          shown={task.state.shown}
          panelRef={task.panelRef}
        />
      ) : null}
      {embedded ? null : (
        <p data-interaction-readout="" aria-live="polite" className="sr-only">
          {spokenFeedback(item, task.state.result, task.state.shown)}
        </p>
      )}
    </div>
  );
}
