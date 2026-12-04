// The Text version of the Watch Gym pitch panel (08-11, UI-SPEC "Watch Gym player" item 4, LRN-07,
// WCAG 2.5.7): every answer kind answered with the keyboard or a screen reader, picking the same
// value the pitch would. `tap-point` uses the tap-pitch Text version's grid cells (two Selects, "Area
// along the pitch" and "Side", graded by `gradeCell`); `pick-zone` a radio list of zone names
// (answers.ts `zoneOptions`); `pick-player` a radio list "{team}, {label}" of the players in the
// frozen frame. Radio rows are `QuizOption` rows, so the ring shows at rest (UI-SPEC fix 1). After the
// reveal the list stays readable with the pick marked and takes no more input.
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useState } from "react";
import { CELL_COLUMNS, CELL_ROWS } from "../interactions/tap-pitch/cells.ts";
import type { Scene } from "../scene/schema.ts";
import type { MissionQuestion } from "../schemas/watchGym.ts";
import {
  QuizOptionFace,
  type QuizOptionState,
  quizOptionClassName,
} from "../ui/lesson/QuizOption.tsx";
import { Select } from "../ui/Select.tsx";
import { type PanelPick, zoneOptions } from "./answers.ts";
import { framePositions, playerLabel } from "./frozenFrame.ts";

const AREA_OPTIONS = CELL_COLUMNS.map((label, i) => ({ value: String(i), label }));
const SIDE_OPTIONS = CELL_ROWS.map((label, i) => ({ value: String(i), label }));

/** One row of a Text version radio list. */
export interface TextOption {
  id: string;
  label: string;
  pick: PanelPick;
}

/** The players of the frozen frame as "{team}, {label}" rows, in frame order. */
export function playerOptions(scene: Scene, at: number): TextOption[] {
  return framePositions(scene, at).map((pos) => {
    const entity = scene.entities.find((e) => e.id === pos.id);
    const team = scene.teams.find((t) => t.id === entity?.team);
    const name = entity ? playerLabel(entity) : pos.id;
    return {
      id: pos.id,
      label: team ? `${team.name}, ${name}` : name,
      pick: { kind: "player", entity: pos.id },
    };
  });
}

/** The radio rows of a `pick-zone` or `pick-player` question; empty for the other kinds. */
export function textOptions(question: MissionQuestion, scene: Scene | null): TextOption[] {
  const { answer } = question;
  if (answer.kind === "pick-zone") {
    return zoneOptions(answer).map((o) => ({
      id: o.id,
      label: o.label,
      pick: { kind: "zone", cells: o.cells, optionId: o.id },
    }));
  }
  if (answer.kind === "pick-player") return scene ? playerOptions(scene, answer.at) : [];
  return [];
}

/** The id of the row a pick stands for, so the radio list shows a pick made on the pitch too. */
function chosenId(pick: PanelPick | null): string | null {
  if (!pick) return null;
  if (pick.kind === "zone") return pick.optionId ?? null;
  if (pick.kind === "player") return pick.entity;
  return null;
}

/** The tap-pitch grid cells as two Selects; a pick only once both an area and a side are chosen. */
function CellSelects({
  onPick,
  locked,
}: {
  onPick: (pick: PanelPick | null) => void;
  locked: boolean;
}) {
  const [col, setCol] = useState<number | null>(null);
  const [row, setRow] = useState<number | null>(null);
  const choose = (nextCol: number | null, nextRow: number | null) => {
    setCol(nextCol);
    setRow(nextRow);
    onPick(
      nextCol !== null && nextRow !== null
        ? { kind: "cell", cell: { col: nextCol, row: nextRow } }
        : null,
    );
  };
  return (
    <div data-text-answer="cells" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
      <Select
        label="Area along the pitch"
        options={AREA_OPTIONS}
        onValueChange={(v) => choose(Number(v), row)}
        disabled={locked}
      />
      <Select
        label="Side"
        options={SIDE_OPTIONS}
        onValueChange={(v) => choose(col, Number(v))}
        disabled={locked}
      />
    </div>
  );
}

export interface TextAnswerProps {
  question: MissionQuestion;
  /** The clip scene, for the players of a `pick-player` question. */
  scene: Scene | null;
  pick: PanelPick | null;
  onPick: (pick: PanelPick | null) => void;
  /** After the reveal: the list shows the pick and takes no more input. */
  locked: boolean;
}

export function TextAnswer({ question, scene, pick, onPick, locked }: TextAnswerProps) {
  if (question.answer.kind === "tap-point") return <CellSelects onPick={onPick} locked={locked} />;

  const options = textOptions(question, scene);
  const chosen = chosenId(pick);
  const label = question.answer.kind === "pick-zone" ? "Zone" : "Player";
  return (
    <BaseRadioGroup
      data-text-answer={question.answer.kind}
      aria-label={label}
      value={chosen}
      onValueChange={(value) => {
        if (locked) return;
        const found = options.find((o) => o.id === String(value));
        if (found) onPick(found.pick);
      }}
      className="flex flex-col gap-2"
    >
      {options.map((option) => {
        const look: QuizOptionState =
          chosen === option.id ? "selected" : locked ? "disabled" : "idle";
        return (
          <BaseRadio.Root
            key={option.id}
            value={option.id}
            data-text-option={option.id}
            readOnly={locked || undefined}
            disabled={look === "disabled" || undefined}
            className={quizOptionClassName(look)}
          >
            <QuizOptionFace label={option.label} state={look} />
          </BaseRadio.Root>
        );
      })}
    </BaseRadioGroup>
  );
}
