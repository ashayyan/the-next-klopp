// The Watch Gym pitch panel (08-08, 08-11, UI-SPEC "Watch Gym player" items 4-5, E12, ADR 0014): a
// plain Pitch Standard with its own legend, beside the clip. It is inert until the clip is first
// played, stepped or scrubbed ("Play the clip first. You can answer while it plays."), then it takes
// the answer of the question's kind:
// - `tap-point`: a tap places "Your answer"; the tap-pitch board and grader do the work (the mission
//   answer is adapted to a tap-pitch item once, never graded by a second grader);
// - `pick-zone`: the 6 x 4 tap-pitch grid in the attacking team's frame; a tap selects the cell
//   under it (`cellOf`), drawn as "Your answer" (the cell edge and the ring at its centre).
// "Check answer" is the screen's one primary and appears only once an answer is placed. After
// checking, the board draws the answer key (drawn in over --duration-draw) and the gap line when a tap
// is outside the tolerance; no danger colour, no shake.
import { type ReactNode, useState } from "react";
import { useStageWidth } from "../content/mdx/SceneStill.tsx";
import { SceneLegend } from "../interactions/SceneLegend.tsx";
import { type Cell, cellCentre, cellOf, cellPolygon } from "../interactions/tap-pitch/cells.ts";
import {
  answerGlyphsOnScreen,
  attackLine,
  CHECK_ANSWER,
  TapBoard,
} from "../interactions/tap-pitch/TapPitch.tsx";
import { clampToRunoff, roundTenth } from "../pitch/drag.ts";
import { AnswerKeyZone, AnswerYoursGlyph } from "../pitch/glyphs/AnswerGlyphs.tsx";
import type { AnswerGlyphId } from "../pitch/glyphs/answerRegistry.ts";
import { Pitch } from "../pitch/Pitch.tsx";
import { autoOrientation, type Orientation, type Pt } from "../pitch/view.ts";
import type { MissionQuestion } from "../schemas/watchGym.ts";
import { Button } from "../ui/Button.tsx";
import {
  answerCells,
  gradePick,
  missionAnswerToTapItem,
  type PanelAnswer,
  type PanelPick,
  type ZoneAnswer,
  zoneAttack,
} from "./answers.ts";

export { missionAnswerToTapItem, type PanelAnswer } from "./answers.ts";

export const PLAY_FIRST = "Play the clip first. You can answer while it plays.";
const PITCH = { length: 105, width: 68 };
const CELL_LINES_X = [1, 2, 3, 4, 5].map((k) => (k * PITCH.length) / 6);
const CELL_LINES_Y = [1, 2, 3].map((k) => (k * PITCH.width) / 4);

export interface PitchPanelProps {
  question: MissionQuestion;
  /** The clip has been played, stepped or scrubbed: the panel takes answers. */
  started: boolean;
  /** The checked answer; while set, the board shows the reveal and takes no more picks. */
  checked: PanelAnswer | null;
  /** "Check answer" was pressed: the graded pick. */
  onCheck: (answer: PanelAnswer) => void;
}

/** The legend entries of a zone or player board: "Your answer" once picked, "The answer" after. */
function pickGlyphs(picked: boolean, checked: PanelAnswer | null): AnswerGlyphId[] {
  if (!checked) return picked ? ["answer-yours"] : [];
  return checked.kind === "shown" ? ["answer-key"] : ["answer-yours", "answer-key"];
}

/** The tap-pitch grid: 1 px dashed lines between the 6 x 4 cells, under every answer glyph. */
function CellGrid() {
  const line = {
    stroke: "var(--pitch-line)",
    strokeOpacity: 0.55,
    strokeWidth: 1,
    strokeDasharray: "4 4",
    vectorEffect: "non-scaling-stroke" as const,
  };
  return (
    <g data-cell-grid="" pointerEvents="none">
      {CELL_LINES_X.map((x) => (
        <line key={`x${x}`} x1={x} y1={0} x2={x} y2={PITCH.width} {...line} />
      ))}
      {CELL_LINES_Y.map((y) => (
        <line key={`y${y}`} x1={0} y1={y} x2={PITCH.length} y2={y} {...line} />
      ))}
    </g>
  );
}

/** "Your answer" on the grid: each picked cell edged in --answer-yours, the ring at their centre. */
function PickedCells({ cells, attack }: { cells: readonly Cell[]; attack: "plus-x" | "minus-x" }) {
  if (cells.length === 0) return null;
  const centres = cells.map((c) => cellCentre(c, attack));
  const at = {
    x: centres.reduce((s, p) => s + p.x, 0) / centres.length,
    y: centres.reduce((s, p) => s + p.y, 0) / centres.length,
  };
  return (
    <g data-picked-cells="">
      {cells.map((cell) => (
        <polygon
          key={`${cell.col}-${cell.row}`}
          data-part="picked-cell"
          points={cellPolygon(cell, attack)
            .map((p) => `${p.x},${p.y}`)
            .join(" ")}
          fill="none"
          stroke="var(--answer-yours)"
          strokeWidth={2}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <AnswerYoursGlyph at={at} variant="tap" />
    </g>
  );
}

/**
 * The `pick-zone` board: the grid in the attacking team's frame, the picked cells, and after the
 * reveal the answer cells as "The answer" zones. A tap anywhere picks the cell under it.
 */
function ZoneBoard({
  answer,
  picked,
  checked,
  onPick,
}: {
  answer: ZoneAnswer;
  picked: readonly Cell[];
  checked: PanelAnswer | null;
  onPick?: (cell: Cell) => void;
}) {
  const [stageRef, width] = useStageWidth(720);
  const orientation: Orientation = autoOrientation(width);
  const attack = zoneAttack(answer);
  const yours = checked ? (checked.kind === "zone" ? checked.cells : []) : picked;
  return (
    <div
      ref={stageRef}
      data-zone-board=""
      className={`flex min-w-0 flex-col gap-2${onPick ? " [&_svg]:cursor-crosshair" : ""}`}
    >
      <Pitch
        title="Tap a zone to answer"
        orientation={orientation}
        length={PITCH.length}
        width={PITCH.width}
        onPitchClick={onPick ? (p) => onPick(cellOf(p, attack)) : undefined}
      >
        <CellGrid />
        {checked
          ? answerCells(answer).map((cell) => (
              <AnswerKeyZone key={`${cell.col}-${cell.row}`} polygon={cellPolygon(cell, attack)} />
            ))
          : null}
        <PickedCells cells={yours} attack={attack} />
      </Pitch>
      <p data-attack-line="" className="text-label text-ink-muted">
        {attackLine(attack, orientation)}
      </p>
    </div>
  );
}

export function PitchPanel({ question, started, checked, onCheck }: PitchPanelProps) {
  const [pick, setPick] = useState<PanelPick | null>(null);
  const open = started && checked === null;
  const { answer } = question;
  const item = missionAnswerToTapItem(question);
  const answerState = checked ? "checked" : pick ? "placed" : "empty";

  let board: ReactNode = null;
  let glyphs: AnswerGlyphId[] = [];
  if (item) {
    const tap = pick?.kind === "tap" ? pick.tap : null;
    const state = checked
      ? {
          answerState: "checked" as const,
          tap: checked.kind === "tap" ? checked.tap : null,
          result: checked.kind === "tap" ? checked.result : null,
          error: false,
        }
      : { answerState: answerState as "empty" | "placed", tap, result: null, error: false };
    // A tap in the run-off or a float-noisy click lands on the field, rounded to 0.1 m (tap-pitch WR-B04).
    const place = (raw: Pt) => {
      if (!open) return;
      setPick({ kind: "tap", tap: roundTenth(clampToRunoff(raw, PITCH, 0)) });
    };
    board = (
      <TapBoard
        item={item}
        state={state}
        caption={false}
        onPick={open ? place : undefined}
        handle={
          open
            ? {
                onMove: (p) => setPick({ kind: "tap", tap: p }),
                onSettle: place,
                onClear: () => setPick(null),
              }
            : undefined
        }
      />
    );
    glyphs = answerGlyphsOnScreen(state);
  } else if (answer.kind === "pick-zone") {
    const picked = pick?.kind === "zone" ? pick.cells : [];
    board = (
      <ZoneBoard
        answer={answer}
        picked={picked}
        checked={checked}
        onPick={open ? (cell) => setPick({ kind: "zone", cells: [cell] }) : undefined}
      />
    );
    glyphs = pickGlyphs(picked.length > 0, checked);
  }

  return (
    <div
      data-pitch-panel=""
      data-answer-kind={answer.kind}
      data-answer-state={answerState}
      data-panel-open={open ? "true" : "false"}
      className="flex min-w-0 flex-col gap-4"
    >
      {started ? null : (
        <p data-panel-inert="" className="text-label text-ink-muted">
          {PLAY_FIRST}
        </p>
      )}
      <div inert={!started}>{board}</div>
      <SceneLegend scene={null} answerGlyphs={glyphs} />
      {open && pick ? (
        <Button
          variant="primary"
          data-primary=""
          className="self-start"
          onClick={() => onCheck(gradePick(question, pick))}
        >
          {CHECK_ANSWER}
        </Button>
      ) : null}
    </div>
  );
}
