// The Watch Gym pitch panel (08-08, 08-11, UI-SPEC "Watch Gym player" items 4-5, E12, ADR 0014): a
// plain Pitch Standard with its own legend, beside the clip. It is inert until the clip is first
// played, stepped or scrubbed ("Play the clip first. You can answer while it plays."), then it takes
// the answer of the question's kind:
// - `tap-point`: a tap places "Your answer"; the tap-pitch board and grader do the work (the mission
//   answer is adapted to a tap-pitch item once, never graded by a second grader);
// - `pick-zone`: the 6 x 4 tap-pitch grid in the attacking team's frame; a tap selects the cell
//   under it (`cellOf`), drawn as "Your answer" (the cell edge and the ring at its centre);
// - `pick-player`: the frozen frame at the question moment (frozenFrame.ts: each team-A player at
//   their last touch, chip "Frozen at {t} s", label "Positions at their last touch"); a tap picks
//   the disc under it (hit-tested in metres), drawn with the placed "Your answer" ring.
// The "Text version" switch above the panel turns the pitch into a still picture and adds the
// keyboard and screen-reader answer path (TextAnswer.tsx) for every kind. "Check answer" is the
// screen's one primary (quiet in embedded mode) and appears only once an answer is placed; the
// standalone "Show the answer" is there any time after Play. After checking, the board draws the
// answer key (drawn in over --duration-draw) and the gap line when a tap is outside the tolerance;
// no danger colour, no shake.
// The "Practise with your own clip" page (08-18, D-30) uses the same panel `ungraded`: there is no
// answer key, so "Show the answer" is left out, "Check answer" reads "See how to check it", and after
// the check the board keeps only "Your answer": no key, no gap, no placeholder answer drawn.
import { type ReactNode, useMemo, useState } from "react";
import { useStageWidth } from "../content/mdx/SceneStill.tsx";
import { SHOW_ANSWER } from "../interactions/reviewCopy.ts";
import { SceneLegend } from "../interactions/SceneLegend.tsx";
import { type Cell, cellCentre, cellOf, cellPolygon } from "../interactions/tap-pitch/cells.ts";
import {
  answerGlyphsOnScreen,
  attackLine,
  CHECK_ANSWER,
  TapBoard,
} from "../interactions/tap-pitch/TapPitch.tsx";
import { clampToRunoff, roundTenth } from "../pitch/drag.ts";
import {
  AnswerKeyGlyph,
  AnswerKeyZone,
  AnswerYoursGlyph,
  KEY_DIAMOND_PX,
} from "../pitch/glyphs/AnswerGlyphs.tsx";
import type { AnswerGlyphId } from "../pitch/glyphs/answerRegistry.ts";
import { discDiameter, unitsPerPx } from "../pitch/glyphs/glyphSize.ts";
import { Chip } from "../pitch/glyphs/MarkGlyphs.tsx";
import { PlayerGlyph } from "../pitch/glyphs/PlayerGlyph.tsx";
import { chipSizePx, placeChip } from "../pitch/glyphs/placement.ts";
import type { GlyphId } from "../pitch/glyphs/registry.ts";
import { Pitch, usePitch } from "../pitch/Pitch.tsx";
import {
  autoOrientation,
  makeView,
  type Orientation,
  type Pt,
  screenToCanonical,
} from "../pitch/view.ts";
import type { Scene } from "../scene/schema.ts";
import type { MissionQuestion } from "../schemas/watchGym.ts";
import { Button } from "../ui/Button.tsx";
import { LINK_CLASS } from "../ui/Link.tsx";
import { Switch } from "../ui/Switch.tsx";
import {
  answerCells,
  gradePick,
  missionAnswerToTapItem,
  type PanelAnswer,
  type PanelPick,
  type PlayerAnswer,
  type ZoneAnswer,
  zoneAttack,
} from "./answers.ts";
import { CLIP_LOADING } from "./ClipStage.tsx";
import {
  FROZEN_LABEL,
  type FramePosition,
  framePositions,
  frozenChipText,
  nearestPosition,
} from "./frozenFrame.ts";
import { TextAnswer } from "./TextAnswer.tsx";

export { missionAnswerToTapItem, type PanelAnswer } from "./answers.ts";

/** The switch of the interaction slot ("Text version"); not imported from the slot, which loads the registry. */
export const TEXT_VERSION = "Text version";
export const PLAY_FIRST = "Play the clip first. You can answer while it plays.";
const PITCH = { length: 105, width: 68 };
const CELL_LINES_X = [1, 2, 3, 4, 5].map((k) => (k * PITCH.length) / 6);
const CELL_LINES_Y = [1, 2, 3].map((k) => (k * PITCH.width) / 4);

export interface PitchPanelProps {
  question: MissionQuestion;
  /** The clip scene once loaded: the frozen frame and players of a `pick-player` question. */
  scene: Scene | null;
  /** The clip has been played, stepped or scrubbed: the panel takes answers. */
  started: boolean;
  /** The checked answer; while set, the board shows the reveal and takes no more picks. */
  checked: PanelAnswer | null;
  /** "Check answer" was pressed: the graded pick. */
  onCheck: (answer: PanelAnswer) => void;
  /** "Show the answer" was pressed (no answer needed). */
  onShow: () => void;
  /** "Check answer" is the screen's primary, or quiet where a page keeps its own (embedded). */
  checkVariant?: "primary" | "quiet";
  /** The words of the check button; "Check answer" by default. */
  checkLabel?: string;
  /** Your own clip: the question's answer is a placeholder; nothing is graded, shown or drawn as a key. */
  ungraded?: boolean;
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
  ungraded,
}: {
  answer: ZoneAnswer;
  picked: readonly Cell[];
  checked: PanelAnswer | null;
  onPick?: (cell: Cell) => void;
  ungraded: boolean;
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
        {checked && !ungraded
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

/** Reach of a tap on a disc, in screen pixels: a 44 px target around a 20 px disc. */
const DISC_REACH_PX = 22;

/**
 * The frozen frame drawn inside the panel pitch: team-A discs at their last touch, the chip "Frozen at
 * {t} s" in the top-left corner (kept inside the SVG by the chip placement rule), "Your answer" as the
 * placed ring around the chosen disc and, after the reveal, "The answer" as a diamond beside the
 * answer disc (beside, not over it, so the disc and its label stay readable).
 */
function FrozenLayer({
  scene,
  frame,
  at,
  yours,
  answerId,
}: {
  scene: Scene;
  frame: readonly FramePosition[];
  at: number;
  yours: string | null;
  answerId: string | null;
}) {
  const { view, orientation, runoff, length } = usePitch();
  const u = unitsPerPx(view.pxPerMetre);
  const text = frozenChipText(at);
  const size = chipSizePx(text);
  const centre = placeChip({
    anchor: { x: 8 + size.width / 2, y: 8 + size.height / 2 },
    ...size,
    view,
  });
  const chip = screenToCanonical(view, centre.x, centre.y);
  const yoursAt = frame.find((p) => p.id === yours);
  const key = frame.find((p) => p.id === answerId);
  let keyAt: Pt | null = null;
  if (key) {
    // Beside the disc: past its "Your answer" ring and halo, then half a diamond, at 45 degrees.
    const r =
      (discDiameter(view.pxPerMetre) / 2 + (4 + 3 + KEY_DIAMOND_PX / 2 + 2) * u) / Math.SQRT2;
    const half = (KEY_DIAMOND_PX / 2) * u;
    const dx = key.x + r > length + runoff - half ? -r : r;
    const dy = key.y - r < -runoff + half ? r : -r;
    keyAt = { x: key.x + dx, y: key.y + dy };
  }
  return (
    <g data-frozen-frame={at}>
      {frame.map((pos) => {
        const entity = scene.entities.find((e) => e.id === pos.id);
        if (!entity) return null;
        const team = scene.teams.find((t) => t.id === entity.team);
        return (
          <g key={pos.id} data-frozen-entity={pos.id}>
            <PlayerGlyph entity={entity} team={team} x={pos.x} y={pos.y} />
          </g>
        );
      })}
      {yoursAt ? <AnswerYoursGlyph at={yoursAt} variant="placed" /> : null}
      {keyAt ? <AnswerKeyGlyph at={keyAt} /> : null}
      <g data-frozen-chip="">
        <Chip
          x={chip.x}
          y={chip.y}
          text={text}
          u={u}
          orientation={orientation}
          anchor="centre"
          part="frozen-chip"
        />
      </g>
    </g>
  );
}

/**
 * The `pick-player` board: the frozen frame at the question moment. A tap picks the disc within 22
 * screen pixels of it (the nearest one), hit-tested in canonical metres through the same view the
 * Pitch builds.
 */
function PlayerBoard({
  scene,
  answer,
  picked,
  checked,
  onPick,
}: {
  scene: Scene;
  answer: PlayerAnswer;
  picked: string | null;
  checked: PanelAnswer | null;
  onPick?: (entity: string) => void;
}) {
  const [stageRef, stageWidth] = useStageWidth(720);
  const orientation: Orientation = autoOrientation(stageWidth);
  const frame = useMemo(() => framePositions(scene, answer.at), [scene, answer.at]);
  const pxPerMetre = useMemo(
    () =>
      makeView({
        length: PITCH.length,
        width: PITCH.width,
        runoff: 3,
        orientation,
        cssWidth: stageWidth,
      }).pxPerMetre,
    [orientation, stageWidth],
  );
  const yours = checked ? (checked.kind === "player" ? checked.entity : null) : picked;
  return (
    <div
      ref={stageRef}
      data-player-board=""
      className={`flex min-w-0 flex-col gap-2${onPick ? " [&_svg]:cursor-pointer" : ""}`}
    >
      <Pitch
        title="Tap a player to answer"
        desc={`${frozenChipText(answer.at)}. ${FROZEN_LABEL}.`}
        orientation={orientation}
        length={PITCH.length}
        width={PITCH.width}
        initialCssWidth={stageWidth}
        onPitchClick={
          onPick
            ? (p) => {
                const id = nearestPosition(frame, p, DISC_REACH_PX / pxPerMetre);
                if (id) onPick(id);
              }
            : undefined
        }
      >
        <FrozenLayer
          scene={scene}
          frame={frame}
          at={answer.at}
          yours={yours}
          answerId={checked ? answer.entity : null}
        />
      </Pitch>
      <p data-frozen-label="" className="text-label text-ink-muted">
        {FROZEN_LABEL}
      </p>
    </div>
  );
}

export function PitchPanel({
  question,
  scene,
  started,
  checked,
  onCheck,
  onShow,
  checkVariant = "primary",
  checkLabel = CHECK_ANSWER,
  ungraded = false,
}: PitchPanelProps) {
  const [pick, setPick] = useState<PanelPick | null>(null);
  const [textVersion, setTextVersion] = useState(false);
  const open = started && checked === null;
  const { answer } = question;
  const item = missionAnswerToTapItem(question);
  const answerState = checked ? "checked" : pick ? "placed" : "empty";
  // The pitch takes taps only in the main version; the Text version keeps it as a still picture.
  const pointer = open && !textVersion;

  let board: ReactNode = null;
  let glyphs: AnswerGlyphId[] = [];
  let extraGlyphs: GlyphId[] = [];
  if (item) {
    const tap = pick?.kind === "tap" ? pick.tap : null;
    const yours = ungraded && checked?.kind === "tap" ? checked.tap : tap;
    // Ungraded: after the check the board keeps "Your answer" as a placed spot, so no key is drawn.
    const state =
      checked && !ungraded
        ? {
            answerState: "checked" as const,
            tap: checked.kind === "tap" ? checked.tap : null,
            result: checked.kind === "tap" ? checked.result : null,
            error: false,
          }
        : {
            answerState: yours ? ("placed" as const) : ("empty" as const),
            tap: yours,
            result: null,
            error: false,
          };
    // A tap in the run-off or a float-noisy click lands on the field, rounded to 0.1 m (tap-pitch WR-B04).
    const place = (raw: Pt) => {
      if (!pointer) return;
      setPick({ kind: "tap", tap: roundTenth(clampToRunoff(raw, PITCH, 0)) });
    };
    board = (
      <TapBoard
        item={item}
        state={state}
        caption={false}
        onPick={pointer ? place : undefined}
        handle={
          pointer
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
        onPick={pointer ? (cell) => setPick({ kind: "zone", cells: [cell] }) : undefined}
        ungraded={ungraded}
      />
    );
    glyphs = ungraded
      ? picked.length > 0
        ? ["answer-yours"]
        : []
      : pickGlyphs(picked.length > 0, checked);
  } else if (answer.kind === "pick-player") {
    const picked = pick?.kind === "player" ? pick.entity : null;
    board = scene ? (
      <PlayerBoard
        scene={scene}
        answer={answer}
        picked={picked}
        checked={checked}
        onPick={pointer ? (entity) => setPick({ kind: "player", entity }) : undefined}
      />
    ) : (
      <p role="status" className="text-label text-ink-muted">
        {CLIP_LOADING}
      </p>
    );
    glyphs = pickGlyphs(picked !== null, checked);
    extraGlyphs = scene ? ["player-a"] : [];
  }

  return (
    <div
      data-pitch-panel=""
      data-answer-kind={answer.kind}
      data-answer-state={answerState}
      data-panel-open={open ? "true" : "false"}
      data-text-version={textVersion ? "true" : "false"}
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex justify-end">
        <Switch label={TEXT_VERSION} checked={textVersion} onCheckedChange={setTextVersion} />
      </div>
      {started ? null : (
        <p data-panel-inert="" className="text-label text-ink-muted">
          {PLAY_FIRST}
        </p>
      )}
      <div inert={!started} className="flex min-w-0 flex-col gap-4">
        {board}
        {textVersion ? (
          <TextAnswer
            question={question}
            scene={scene}
            pick={pick}
            onPick={(next) => {
              if (open) setPick(next);
            }}
            locked={!open}
          />
        ) : null}
      </div>
      <SceneLegend scene={null} extraGlyphs={extraGlyphs} answerGlyphs={glyphs} />
      {open ? (
        <div data-answer-actions="" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {pick ? (
            <Button
              variant={checkVariant}
              data-primary={checkVariant === "primary" ? "" : undefined}
              onClick={() => onCheck(gradePick(question, pick))}
            >
              {checkLabel}
            </Button>
          ) : null}
          {ungraded ? null : (
            <button
              type="button"
              data-show-answer=""
              className={`inline-flex min-h-11 cursor-pointer items-center text-label ${LINK_CLASS}`}
              onClick={onShow}
            >
              {SHOW_ANSWER}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
