// `arrange-shape` (06-UI-SPEC "arrange-shape", D-18, D-19, D-20, D-44): the learner answers by moving
// N discs into a shape on the Pitch Standard (a back four, a midfield three). "Check shape" grades it
// with grade.ts (a perfect one-to-one matching of discs to target spots within the tolerance, never
// the minimum-total-distance assignment) and the reveal draws each disc's your-answer ring, the
// target diamonds and a gap line for every disc over the tolerance. The reveal is a step the learner
// presses, never a timer, and the whole screen is a function of one driver value
// { answerState, positions, t } (ADR 0012 rule 1), written to the root as `data-arrange-shape` and
// `data-answer-state` for the walker oracle. No shake, no confetti, no score.
// The text version is ArrangeShapeFallback.tsx, which shares the board, the panel and the task hook.
import { type Ref, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { useLessonFrame } from "../../content/runtime/context.ts";
import {
  AnswerKeyGlyph,
  AnswerYoursGlyph,
  CalloutGlyph,
  CalloutList,
  GapLine,
} from "../../pitch/glyphs/AnswerGlyphs.tsx";
import type { AnswerGlyphId } from "../../pitch/glyphs/answerRegistry.ts";
import { HighlightGlyph, ZoneGlyph } from "../../pitch/glyphs/MarkGlyphs.tsx";
import { placeCallouts } from "../../pitch/glyphs/placement.ts";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch, usePitch } from "../../pitch/Pitch.tsx";
import { autoOrientation, type Orientation, type Pt } from "../../pitch/view.ts";
import { CaptionLine } from "../../scene/playback/SceneCaption.tsx";
import type { Scene, SceneEntity } from "../../scene/schema.ts";
import type { ArrangeShapeItem } from "../../schemas/lesson.ts";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import { QUIZ_CORRECT, QUIZ_INCORRECT } from "../../ui/lesson/QuizOption.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { useAnswerTimer } from "../answerTimer.ts";
import { ReviewButtons } from "../ReviewButtons.tsx";
import { HERE_IS_THE_ANSWER } from "../reviewCopy.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { ArrangeShapeProps } from "../schemas.ts";
import { attackLine } from "../tap-pitch/TapPitch.tsx";
import type { AnswerReport, InteractionComponentProps } from "../types.ts";
import {
  attackOf,
  calloutsOf,
  cellNameOf,
  countLine,
  gradeShape,
  gradeZones,
  isZoneItem,
  type ShapeResult,
  startPositions,
  TEXT_VERSION_NOTE,
  zoneCountLine,
  zoneResultAsShape,
} from "./grade.ts";

export const CHECK_SHAPE = "Check shape";
const PITCH_LENGTH_M = 105;
const PITCH_WIDTH_M = 68;
const TEAM = { id: "team-a", name: "Team A" } as const;

/** The polite readout when a disc is picked up for tap then tap (WCAG 2.5.7, 06-UI-SPEC item 2). */
export const selectedLine = (label: string) =>
  `Number ${label} selected. Tap the pitch to place it.`;
const deselectedLine = (label: string) => `Number ${label} deselected.`;
/** The polite readout when a disc settles: after a drop, a settled run of arrows or a placing tap. */
export const placedLine = (label: string, cell: string) => `Number ${label}: ${cell}.`;

export type ShapeAnswerState = "start" | "moved" | "checked";

/** The one value the screen is drawn from (ADR 0012 rule 1); the oracle reads it from the DOM. */
export interface ShapeDriver {
  answerState: ShapeAnswerState;
  positions: Record<string, Pt>;
  /** Scene time in seconds; 0 while the item has no context scene (it has none yet). */
  t: number;
}

/** The quiz item a step names; a missing or wrong-typed item is a content bug `quiz-ref` blocks. */
export function findShapeItem(itemId: string, quiz: readonly { id: string; type: string }[]) {
  const item = quiz.find((q) => q.id === itemId);
  if (!item) throw new Error(`Quiz item “${itemId}” is not in quiz[]`);
  if (item.type !== "arrange-shape") {
    throw new Error(`Quiz item “${itemId}” is of type “${item.type}”, not “arrange-shape”`);
  }
  return item as ArrangeShapeItem;
}

/** A shirt number is drawn as a number; any other label (RB, CM) as the label itself. */
const SHIRT_NUMBER = /^[1-9]\d?$/;

/**
 * The board as a Scene (kind "board"): the learner's discs on one frame and one `shape` annotation
 * per pair of `shapeLines`, so the lines follow the discs while they move ("show the inside").
 */
export function shapeScene(item: ArrangeShapeItem): Scene {
  const n = item.players.length;
  return {
    id: `arrange-shape-${item.id}`,
    schemaVersion: 1,
    kind: "board",
    label: `Board with ${n} players to arrange into a shape`,
    pitch: { length: PITCH_LENGTH_M, width: PITCH_WIDTH_M },
    teams: [
      {
        id: TEAM.id,
        name: TEAM.name,
        side: "a",
        attack: { "1": attackOf(item) === "plus-x" ? "ltr" : "rtl" },
      },
    ],
    entities: item.players.map((p) => ({
      id: p.id,
      type: "player" as const,
      team: TEAM.id,
      ...(SHIRT_NUMBER.test(p.label) ? { number: Number(p.label) } : { label: p.label }),
    })),
    frames: [{ t: 0, positions: startPositions(item) }],
    events: [],
    annotations: (item.shapeLines ?? []).map(([from, to], i) => ({
      id: `shape-line-${i + 1}`,
      type: "shape" as const,
      team: TEAM.id,
      members: [from, to],
    })),
    source: {
      type: "authored",
      sourceIds: [],
      licence: "project-authored",
      attribution: "Authored for The Next Klopp",
      shippable: true,
    },
  };
}

const isPlayer = (entity: SceneEntity) => entity.type === "player";

/** A point kept on the field and rounded to 0.1 m: a disc never rests outside the pitch. */
export function clampToPitch(p: Pt): Pt {
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    x: round(Math.min(PITCH_LENGTH_M, Math.max(0, p.x))),
    y: round(Math.min(PITCH_WIDTH_M, Math.max(0, p.y))),
  };
}

/** The text a learner reads after checking: the verdict, the count and the explanation. */
export function feedbackLines(
  item: ArrangeShapeItem,
  result: ShapeResult,
): { verdict: string; count: string; note: string | null; explanation: string } {
  return {
    verdict: result.correct ? QUIZ_CORRECT : QUIZ_INCORRECT,
    count: isZoneItem(item)
      ? `${result.withinCount} of ${result.pairs.length} players in their zone`
      : countLine(result),
    note: result.text ? TEXT_VERSION_NOTE : null,
    explanation: item.explanation,
  };
}

/** The text the polite region speaks after checking: the panel's lines in one run. */
export function spokenFeedback(
  item: ArrangeShapeItem,
  result: ShapeResult | null,
  shown = false,
): string {
  if (!result) return "";
  const lines = feedbackLines(item, result);
  return [
    shown ? HERE_IS_THE_ANSWER : `${lines.verdict}.`,
    lines.count,
    lines.note,
    lines.explanation,
  ]
    .filter((part): part is string => part !== null)
    .join(" ");
}

/** The legend entries on screen: the answer notation is drawn only after checking. */
export function answerGlyphsOnScreen(result: ShapeResult | null): AnswerGlyphId[] {
  if (!result) return [];
  const ids: AnswerGlyphId[] = ["answer-yours", "answer-key"];
  if (result.pairs.some((p) => !p.within)) ids.push("gap");
  if (calloutsOf(result).length > 0) ids.push("callout");
  return ids;
}

interface TaskState {
  answerState: ShapeAnswerState;
  positions: Record<string, Pt>;
  result: ShapeResult | null;
  /** The disc picked up for tap then tap; null when none, and always null once checked. */
  selected: string | null;
  /** Review mode: "Show the answer" was pressed, so nothing was graded right or wrong. */
  shown?: boolean;
}

/**
 * What both versions hold: the positions, the graded result, the panel focus and `onDone`. In
 * review mode (`review`) the page owns "Next card", so `onDone` is never called.
 */
export function useShapeTask(
  item: ArrangeShapeItem,
  onDone: () => void,
  onAnswer?: (report: AnswerReport) => void,
  review = false,
) {
  const elapsed = useAnswerTimer();
  const [state, setState] = useState<TaskState>(() => ({
    answerState: "start",
    positions: startPositions(item),
    result: null,
    selected: null,
  }));
  const panelRef = useRef<HTMLDivElement>(null);
  const called = useRef(false);
  const checked = state.answerState === "checked";

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!checked || called.current) return;
    called.current = true;
    // The first check is the answer (D-41): one gap in metres per player and where each disc stood.
    if (state.shown) {
      onAnswer?.({ itemId: item.id, correct: false, shown: true, ms: elapsed() });
    } else if (state.result) {
      const errorsM = state.result.pairs.map((pair) => pair.distance);
      onAnswer?.({
        itemId: item.id,
        correct: state.result.correct,
        errorM: Math.max(0, ...errorsM),
        errorsM,
        positions: state.result.pairs.map((pair) => ({
          id: pair.playerId,
          x: pair.at.x,
          y: pair.at.y,
        })),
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
    /** A drag, a nudge or a typed cell: the disc is where the learner put it. After checking, nothing moves. */
    move(id: string, p: Pt) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : { ...s, answerState: "moved", positions: { ...s.positions, [id]: clampToPitch(p) } },
      );
    },
    /** Tap on a disc: pick it up, or put it down again when it is the one already picked up. */
    toggleSelect(id: string) {
      setState((s) =>
        s.answerState === "checked" ? s : { ...s, selected: s.selected === id ? null : id },
      );
    },
    /** "Check shape" on the main version; allowed before any move (the start is never solved). */
    check() {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : {
              answerState: "checked",
              positions: s.positions,
              result: isZoneItem(item)
                ? zoneResultAsShape(item, gradeZones(item, s.positions))
                : gradeShape(item, s.positions),
              selected: null,
            },
      );
    },
    /**
     * Review mode: reveal the answer over the discs where they stand (or the graded cells of the text
     * version). The gap lines are drawn; nothing is graded right or wrong.
     */
    show(result?: ShapeResult, positions?: Record<string, Pt>) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : {
              answerState: "checked",
              positions: positions ?? s.positions,
              result: result ?? gradeShape(item, s.positions),
              selected: null,
              shown: true,
            },
      );
    },
    /** A graded shape from the text version. */
    submit(result: ShapeResult, positions: Record<string, Pt>) {
      setState((s) =>
        s.answerState === "checked"
          ? s
          : { answerState: "checked", positions, result, selected: null },
      );
    },
  };
}

/** After checking: gap lines, target diamonds and your-answer rings, drawn in over --duration-draw. */
function RevealLayer({ result }: { result: ShapeResult }) {
  const { view } = usePitch();
  // At most three balloons, each beside its disc and clear of every disc, ring, diamond and balloon
  // (placed in screen space, so the rule holds in both orientations).
  const balloons = placeCallouts({
    targets: calloutsOf(result).map((c) => ({ at: c.at, toward: c.target })),
    discs: result.pairs.map((p) => p.at),
    glyphs: [...result.pairs.map((p) => p.at), ...result.pairs.map((p) => p.target)],
    view,
  });
  return (
    <g data-layer="answer">
      <g data-layer="gaps">
        {result.pairs.map((pair) =>
          pair.within ? null : <GapLine key={pair.playerId} from={pair.at} to={pair.target} />,
        )}
      </g>
      <g data-layer="keys" className="animate-[draw-in_var(--duration-draw)_var(--ease-ui)_both]">
        {result.pairs.map((pair) => (
          <AnswerKeyGlyph key={pair.playerId} at={pair.target} />
        ))}
      </g>
      <g data-layer="yours">
        {result.pairs.map((pair) => (
          <AnswerYoursGlyph key={pair.playerId} at={pair.at} variant="placed" />
        ))}
      </g>
      <g data-layer="callouts">
        {balloons.map((b) => (
          <CalloutGlyph key={b.n} n={b.n} at={b.at} target={b.target} />
        ))}
      </g>
    </g>
  );
}

export interface ShapeBoardProps {
  /** Zone-item zones, drawn outlined with their labels behind the discs (08.1-15). */
  zones?: ArrangeShapeItem["zones"];
  item: ArrangeShapeItem;
  scene: Scene;
  positions: Readonly<Record<string, Pt>>;
  result: ShapeResult | null;
  /**
   * Drag, arrow keys and tap then tap on the discs (main version); absent on the text version's
   * still board. `onPick` is a tap on the pitch itself: it moves the disc picked up, if any.
   */
  draggable?: {
    onMove: (id: string, p: Pt) => void;
    onSettle: (id: string, p: Pt) => void;
    onTap: (id: string) => void;
    onPick: (p: Pt) => void;
  };
  /** The disc picked up for tap then tap, drawn with the dashed highlight ring before checking. */
  selected?: string | null;
  /** The board has moved to this orientation; the parent needs it for the attack line. */
  onOrientation?: (o: Orientation) => void;
}

/** The pitch with the discs and, once checked, the answer notation. Nothing hints at the targets before. */
export function ShapeBoard({
  scene,
  positions,
  result,
  draggable,
  selected = null,
  onOrientation,
  zones,
}: ShapeBoardProps) {
  const [stageRef, width] = useStageWidth(720);
  const orientation = autoOrientation(width);
  useEffect(() => onOrientation?.(orientation), [orientation, onOrientation]);
  const live = Boolean(draggable) && result === null;
  // The Captions setting (D-43); on outside a lesson frame. The board moves nothing by itself, so
  // its caption is the count line once checked (the panel below speaks it, this line does not).
  const captions = useLessonFrame()?.captions ?? true;
  return (
    <div ref={stageRef} data-shape-board="" className="flex min-w-0 flex-col gap-2">
      <Pitch
        title={scene.label}
        desc={describeScene(scene)}
        orientation={orientation}
        length={PITCH_LENGTH_M}
        width={PITCH_WIDTH_M}
        interactive={live}
        onPitchClick={live ? draggable?.onPick : undefined}
      >
        {(zones ?? []).map((z) => (
          <ZoneGlyph key={z.id} points={z.polygon.map(([x, y]) => ({ x, y }))} label={z.label} />
        ))}
        <SceneLayer
          scene={scene}
          t={0}
          mode="stepped"
          positions={positions}
          draggable={live ? isPlayer : undefined}
          onEntityMove={draggable?.onMove}
          onEntityEnd={draggable?.onSettle}
          onEntityTap={draggable ? (id) => draggable.onTap(id) : undefined}
        />
        {live && selected && positions[selected] ? (
          <HighlightGlyph x={positions[selected].x} y={positions[selected].y} />
        ) : null}
        {result ? <RevealLayer result={result} /> : null}
      </Pitch>
      {captions ? <CaptionLine text={result ? countLine(result) : null} /> : null}
    </div>
  );
}

/** The feedback panel (Surface panel): the verdict with icon and words, the count, the explanation. */
export function ShapeFeedback({
  item,
  result,
  shown = false,
  panelRef,
}: {
  item: ArrangeShapeItem;
  result: ShapeResult;
  /** Review mode, "Show the answer": the neutral line replaces the verdict. */
  shown?: boolean;
  panelRef: Ref<HTMLDivElement>;
}) {
  const lines = feedbackLines(item, result);
  const callouts = calloutsOf(result);
  return (
    <div ref={panelRef} tabIndex={-1} data-shape-feedback="" className="focus:outline-none">
      <Surface level="panel" className="flex flex-col gap-2 rounded-md px-6 py-4">
        {shown ? (
          <p data-quiz-result="shown" className="font-semibold text-body">
            {HERE_IS_THE_ANSWER}
          </p>
        ) : (
          <p data-quiz-feedback className="flex items-center gap-2 font-semibold text-label">
            {result.correct ? (
              <CheckIcon className="size-4 shrink-0" />
            ) : (
              <CrossIcon className="size-4 shrink-0" />
            )}
            <span>{lines.verdict}</span>
          </p>
        )}
        <p data-shape-count="" className="text-body">
          {lines.count}
        </p>
        {callouts.length > 0 ? (
          <CalloutList items={callouts.map((c) => ({ n: c.n, text: c.text }))} />
        ) : null}
        {lines.note ? (
          <p data-shape-note="" className="text-label text-ink-muted">
            {lines.note}
          </p>
        ) : null}
        <p className="max-w-prose text-body">{lines.explanation}</p>
      </Surface>
    </div>
  );
}

/** The driver value written to the root: what the oracle and the screen both read. */
export function driverOf(state: TaskState): ShapeDriver {
  return { answerState: state.answerState, positions: state.positions, t: 0 };
}

export default function ArrangeShape({
  props,
  quiz,
  onDone,
  onAnswer,
  mode = "lesson",
}: InteractionComponentProps<ArrangeShapeProps>) {
  const item = findShapeItem(props.itemId, quiz);
  const review = mode === "review";
  const task = useShapeTask(item, onDone, onAnswer, review);
  const scene = useMemo(() => shapeScene(item), [item]);
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const driver = driverOf(task.state);
  const attack = attackOf(item);
  // What the polite readout says: set when a disc is picked up, put down or settles (a drop, a
  // settled run of arrows, a placing tap), not on every arrow press, so a screen reader is not
  // read each metre.
  const [said, setSaid] = useState("");
  const labelOf = (id: string) => item.players.find((p) => p.id === id)?.label ?? id;
  const settle = (id: string, p: Pt) => {
    task.move(id, p);
    setSaid(placedLine(labelOf(id), cellNameOf(clampToPitch(p), attack)));
  };
  const tap = (id: string) => {
    setSaid(task.state.selected === id ? deselectedLine(labelOf(id)) : selectedLine(labelOf(id)));
    task.toggleSelect(id);
  };
  const pick = (p: Pt) => {
    const id = task.state.selected;
    if (id) settle(id, p);
  };

  return (
    <div
      data-arrange-shape={JSON.stringify(driver)}
      data-answer-state={task.state.answerState}
      data-done={task.checked ? "true" : undefined}
      className="flex w-full min-w-0 max-w-180 flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        {review ? null : <p className="font-semibold text-body text-ink">{item.question}</p>}
        <p data-attack-line="" className="text-label text-ink-muted">
          {attackLine(attack, orientation)}
        </p>
      </div>
      <ShapeBoard
        item={item}
        scene={scene}
        zones={isZoneItem(item) ? item.zones : undefined}
        positions={task.state.positions}
        result={task.state.result}
        draggable={{ onMove: task.move, onSettle: settle, onTap: tap, onPick: pick }}
        selected={task.state.selected}
        onOrientation={setOrientation}
      />
      <p data-shape-readout="" role="status" aria-live="polite" className="min-h-6 text-label">
        {said}
      </p>
      <SceneLegend
        scene={scene}
        // The dashed ring of tap then tap is on the pitch until the shape is checked.
        extraGlyphs={task.checked ? undefined : ["highlight"]}
        answerGlyphs={answerGlyphsOnScreen(task.state.result)}
      />
      {task.checked ? null : review ? (
        <ReviewButtons checkLabel={CHECK_SHAPE} onCheck={task.check} onShow={() => task.show()} />
      ) : (
        <Button variant="primary" onClick={task.check} className="self-start">
          {CHECK_SHAPE}
        </Button>
      )}
      {task.checked && task.state.result ? (
        <ShapeFeedback
          item={item}
          result={task.state.result}
          shown={task.state.shown}
          panelRef={task.panelRef}
        />
      ) : null}
      <p data-interaction-readout="" aria-live="polite" className="sr-only">
        {spokenFeedback(item, task.state.result, task.state.shown)}
      </p>
    </div>
  );
}
