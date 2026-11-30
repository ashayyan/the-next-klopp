// The Watch Gym pitch panel (08-08, UI-SPEC "Watch Gym player" items 4-5, E12, ADR 0014): a plain
// Pitch Standard with its own legend, beside the clip. It is inert until the clip is first played,
// stepped or scrubbed ("Play the clip first. You can answer while it plays."), then a tap places
// "Your answer" (tap-point, Level 1). The tap-pitch board and grader do the work: the mission answer is
// adapted to a tap-pitch item once and graded by `gradeTap`, never by a second grader. "Check answer"
// is the screen's one primary and appears only once an answer is placed. After checking, the board
// draws the answer key (drawn in over --duration-draw) and the gap line when the tap is outside the
// tolerance; no danger colour, no shake.
import { useState } from "react";
import { SceneLegend } from "../interactions/SceneLegend.tsx";
import { gradeTap, type TapResult } from "../interactions/tap-pitch/grade.ts";
import {
  answerGlyphsOnScreen,
  CHECK_ANSWER,
  TapBoard,
} from "../interactions/tap-pitch/TapPitch.tsx";
import { clampToRunoff, roundTenth } from "../pitch/drag.ts";
import type { Pt } from "../pitch/view.ts";
import type { TapPitchItem } from "../schemas/lesson.ts";
import type { MissionQuestion } from "../schemas/watchGym.ts";
import { Button } from "../ui/Button.tsx";

export const PLAY_FIRST = "Play the clip first. You can answer while it plays.";
const PITCH = { length: 105, width: 68 };

/**
 * The tap-pitch item of a `tap-point` question (its spot and tolerance in canonical metres), so the
 * panel draws and grades with the tap-pitch board and grader; null for any other answer kind.
 */
export function missionAnswerToTapItem(question: MissionQuestion): TapPitchItem | null {
  const { answer } = question;
  if (answer.kind !== "tap-point") return null;
  return {
    id: question.id,
    type: "tap-pitch",
    question: question.prompt,
    answer: { kind: "point", x: answer.x, y: answer.y, tolerance: answer.tolerance },
    explanation: question.revealText,
  };
}

export interface PanelAnswer {
  tap: Pt;
  result: TapResult;
}

export interface PitchPanelProps {
  item: TapPitchItem;
  /** The clip has been played, stepped or scrubbed: the panel takes answers. */
  started: boolean;
  /** The checked answer; while set, the board shows the reveal and takes no more taps. */
  checked: PanelAnswer | null;
  /** "Check answer" was pressed: the graded tap. */
  onCheck: (answer: PanelAnswer) => void;
}

export function PitchPanel({ item, started, checked, onCheck }: PitchPanelProps) {
  const [tap, setTap] = useState<Pt | null>(null);
  const open = started && checked === null;
  const state = checked
    ? { answerState: "checked" as const, tap: checked.tap, result: checked.result, error: false }
    : {
        answerState: tap ? ("placed" as const) : ("empty" as const),
        tap,
        result: null,
        error: false,
      };
  // A tap in the run-off or a float-noisy click lands on the field, rounded to 0.1 m (tap-pitch WR-B04).
  const place = (raw: Pt) => {
    if (!open) return;
    setTap(roundTenth(clampToRunoff(raw, PITCH, 0)));
  };
  return (
    <div
      data-pitch-panel=""
      data-answer-state={state.answerState}
      data-panel-open={open ? "true" : "false"}
      className="flex min-w-0 flex-col gap-4"
    >
      {started ? null : (
        <p data-panel-inert="" className="text-label text-ink-muted">
          {PLAY_FIRST}
        </p>
      )}
      <div inert={!started}>
        <TapBoard
          item={item}
          state={state}
          caption={false}
          onPick={open ? place : undefined}
          handle={
            open
              ? { onMove: (p) => setTap(p), onSettle: place, onClear: () => setTap(null) }
              : undefined
          }
        />
      </div>
      <SceneLegend scene={null} answerGlyphs={answerGlyphsOnScreen(state)} />
      {open && tap ? (
        <Button
          variant="primary"
          data-primary=""
          className="self-start"
          onClick={() => onCheck({ tap, result: gradeTap(item, tap) })}
        >
          {CHECK_ANSWER}
        </Button>
      ) : null}
    </div>
  );
}
