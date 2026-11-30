// The text version of `tap-pitch` (06-UI-SPEC "tap-pitch" item 7, LRN-07, DragTable pattern): the
// same question answered without the pointer. With named `zones[]` one radio list of the zone labels
// (QuizOption rows); otherwise two Selects, "Area along the pitch" and "Side", that name a cell of the
// 6 x 4 grid (side by side from 480 px, stacked below). The board above stays on screen as a still
// picture and, after checking, shows the answer glyph exactly as the main version does.
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { useId, useState } from "react";
import type { Orientation } from "../../pitch/view.ts";
import { Button } from "../../ui/Button.tsx";
import {
  QuizOptionFace,
  type QuizOptionState,
  quizOptionClassName,
} from "../../ui/lesson/QuizOption.tsx";
import { Select } from "../../ui/Select.tsx";
import { ReviewButtons } from "../ReviewButtons.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import type { TapPitchProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { CELL_COLUMNS, CELL_ROWS, type Cell, cellCentre, cellName } from "./cells.ts";
import { attackOf, gradeCell, gradeZone } from "./grade.ts";
import {
  answerGlyphsOnScreen,
  attackLine,
  CHECK_ANSWER,
  driverOf,
  findTapItem,
  spokenFeedback,
  TapBoard,
  TapFeedback,
  type TapPitchPlacementProps,
  useContextFrame,
  useTapTask,
} from "./TapPitch.tsx";

export const PICK_AREA_AND_SIDE = "Pick an area and a side first.";
export const PICK_A_ZONE = "Pick a zone first.";

const AREA_OPTIONS = CELL_COLUMNS.map((label, i) => ({ value: String(i), label }));
const SIDE_OPTIONS = CELL_ROWS.map((label, i) => ({ value: String(i), label }));

export default function TapPitchFallback({
  props,
  quiz,
  onDone,
  onAnswer,
  mode = "lesson",
  placement,
}: InteractionComponentProps<TapPitchProps> & TapPitchPlacementProps) {
  const item = findTapItem(props.itemId, quiz);
  const review = mode === "review";
  const embedded = mode === "placement";
  const task = useTapTask(item, onDone, onAnswer, review || embedded);
  const context = useContextFrame(item);
  const attack = attackOf(item);
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const [col, setCol] = useState<string | null>(null);
  const [row, setRow] = useState<string | null>(null);
  const [zoneId, setZoneId] = useState<string | null>(null);
  // Bumped on "Not sure yet" so the two uncontrolled Selects remount empty (WR-A-03).
  const [pickKey, setPickKey] = useState(0);
  const id = useId();
  const errorId = `${id}-error`;
  const zones = item.zones;
  const cell: Cell | null =
    col !== null && row !== null ? { col: Number(col), row: Number(row) } : null;
  const complete = zones ? zoneId !== null : cell !== null;
  const pendingTap = zones ? null : cell ? cellCentre(cell, attack) : null;
  const chosenName = zones
    ? (zones.find((z) => z.id === zoneId)?.label ?? null)
    : cell
      ? cellName(cell)
      : null;
  const t = context?.t ?? 0;
  const driver = task.checked
    ? driverOf(task.state, t)
    : { answerState: complete ? ("placed" as const) : ("empty" as const), tap: pendingTap, t };

  /** The graded choice so far, or null while the list is still incomplete. */
  function gradedChoice() {
    return zones
      ? zoneId === null
        ? null
        : gradeZone(item, zoneId)
      : cell
        ? gradeCell(item, cell)
        : null;
  }

  function check() {
    if (task.checked) return;
    const result = gradedChoice();
    if (result) task.submit(result);
    else task.fail();
  }

  return (
    <div
      data-tap-pitch={JSON.stringify(driver)}
      data-answer-state={driver.answerState}
      data-version="text"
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
      <TapBoard item={item} state={task.state} context={context} onOrientation={setOrientation} />
      <SceneLegend scene={context?.scene ?? null} answerGlyphs={answerGlyphsOnScreen(task.state)} />
      {zones ? (
        <BaseRadioGroup
          aria-label="Zone"
          aria-describedby={task.state.error ? errorId : undefined}
          value={zoneId}
          onValueChange={(value) => {
            if (!task.checked) setZoneId(String(value));
          }}
          className="flex flex-col gap-2"
        >
          {zones.map((zone) => {
            const graded = task.checked ? gradeZone(item, zone.id) : null;
            const look: QuizOptionState = !task.checked
              ? zoneId === zone.id
                ? "selected"
                : "idle"
              : graded?.correct
                ? "correct"
                : zoneId === zone.id
                  ? "incorrect"
                  : "disabled";
            const revealed = look === "correct" || look === "incorrect";
            return (
              <BaseRadio.Root
                key={zone.id}
                value={zone.id}
                data-tap-zone={zone.id}
                data-answer={revealed ? look : undefined}
                readOnly={revealed || undefined}
                disabled={look === "disabled" || undefined}
                className={quizOptionClassName(look)}
              >
                <QuizOptionFace label={zone.label} state={look} />
              </BaseRadio.Root>
            );
          })}
        </BaseRadioGroup>
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
          <Select
            key={`col-${pickKey}`}
            label="Area along the pitch"
            options={AREA_OPTIONS}
            onValueChange={setCol}
            disabled={task.checked}
          />
          <Select
            key={`row-${pickKey}`}
            label="Side"
            options={SIDE_OPTIONS}
            onValueChange={setRow}
            disabled={task.checked}
          />
        </div>
      )}
      <p data-tap-readout="" role="status" aria-live="polite" className="min-h-6 text-label">
        {chosenName ? `Your answer: ${chosenName}.` : ""}
      </p>
      {task.state.error ? (
        <p id={errorId} data-tap-error="" className="text-danger text-label">
          {zones ? PICK_A_ZONE : PICK_AREA_AND_SIDE}
        </p>
      ) : null}
      {embedded ? (
        placement?.({
          placed: complete,
          checked: task.checked,
          result: task.state.result,
          commit: check,
          // A spot picked before "Not sure yet" is not an answer: clear it so no pick shows as wrong.
          skip: () => {
            setZoneId(null);
            setCol(null);
            setRow(null);
            setPickKey((k) => k + 1);
            task.show(null);
          },
        })
      ) : task.checked ? null : review ? (
        <ReviewButtons
          checkLabel={CHECK_ANSWER}
          onCheck={check}
          onShow={() => task.show(gradedChoice())}
          describedBy={task.state.error ? errorId : undefined}
        />
      ) : (
        <Button
          variant="primary"
          onClick={check}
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
