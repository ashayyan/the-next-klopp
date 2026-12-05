// The text version of `arrange-shape` (06-UI-SPEC "arrange-shape" item 6, LRN-07, DragTable pattern):
// the same question answered without the pointer. A table with one row per player, "Player" and
// "Grid cell" (a Select of the 24 cells of the 6 x 4 grid, grouped by column), then "Check shape".
// Grading uses each cell's centre with the tolerance widened to half a cell diagonal, and the panel
// says so. The board above stays on screen as a still picture: the discs stand where the chosen cells
// put them, and after checking the answer notation is drawn exactly as the main version does.
import { useMemo, useState } from "react";
import type { Pt } from "../../pitch/view.ts";
import { Button } from "../../ui/Button.tsx";
import { Select, type SelectGroup, type SelectOption } from "../../ui/Select.tsx";
import { ReviewButtons } from "../ReviewButtons.tsx";
import { SceneLegend } from "../SceneLegend.tsx";
import type { ArrangeShapeProps } from "../schemas.ts";
import { CELL_COLUMNS, CELL_ROWS, type Cell, cellCentre, cellName } from "../tap-pitch/cells.ts";
import { attackLine } from "../tap-pitch/TapPitch.tsx";
import type { InteractionComponentProps } from "../types.ts";
import {
  answerGlyphsOnScreen,
  CHECK_SHAPE,
  driverOf,
  findShapeItem,
  ShapeBoard,
  ShapeFeedback,
  shapeScene,
  spokenFeedback,
  useShapeTask,
} from "./ArrangeShape.tsx";
import {
  attackOf,
  gradeShapeCells,
  gradeZones,
  isZoneItem,
  startPositions,
  zoneCentroid,
  zoneResultAsShape,
} from "./grade.ts";

const cellValue = (cell: Cell) => `${cell.col}-${cell.row}`;

function parseCell(value: string): Cell {
  const [col, row] = value.split("-").map(Number);
  return { col: col ?? 0, row: row ?? 0 };
}

const GROUPS: readonly SelectGroup[] = CELL_COLUMNS.map((column, col) => ({
  label: column,
  options: CELL_ROWS.map((_, row) => ({
    value: cellValue({ col, row }),
    label: cellName({ col, row }),
  })),
}));
const OPTIONS: readonly SelectOption[] = GROUPS.flatMap((g) => g.options);

export default function ArrangeShapeFallback({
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
  const attack = attackOf(item);
  const [orientation, setOrientation] = useState<"horizontal" | "vertical">("horizontal");
  const [cells, setCells] = useState<Record<string, Cell>>({});
  const [zonesChosen, setZonesChosen] = useState<Record<string, string>>({});
  const zoneItem = isZoneItem(item);
  // The middle of each zone of the task, by zone id: a chosen zone puts its disc there, and the
  // grade reads it as the player's position, so the Text version and the drag share one grade
  // (08.1-UI-SPEC positions-overview: "grading is the same zone grade as the drag").
  const zoneCentres = useMemo(
    () =>
      new Map(
        (item.zones ?? []).map((z) => [z.id, zoneCentroid(z.polygon.map(([x, y]) => ({ x, y })))]),
      ),
    [item],
  );

  // The board follows the table: a chosen cell or zone puts its disc on the cell or zone centre.
  const picked: Record<string, Pt> = zoneItem
    ? Object.fromEntries(
        Object.entries(zonesChosen).flatMap(([id, zoneId]) => {
          const centre = zoneCentres.get(zoneId);
          return centre ? [[id, centre]] : [];
        }),
      )
    : Object.fromEntries(Object.entries(cells).map(([id, cell]) => [id, cellCentre(cell, attack)]));
  const positions: Record<string, Pt> = task.checked
    ? task.state.positions
    : {
        ...startPositions(item),
        ...picked,
      };
  const driver = task.checked
    ? driverOf(task.state)
    : {
        answerState: Object.keys(picked).length > 0 ? ("moved" as const) : ("start" as const),
        positions,
        t: 0,
      };

  // One grade for every version (T-08.1-31): a zone item grades by zone membership with the chosen
  // zone's centre as the player's position, adapted into the shape machinery exactly as the drag.
  function gradeNow() {
    if (!zoneItem) return gradeShapeCells(item, cells);
    return zoneResultAsShape(item, gradeZones(item, picked));
  }

  function check() {
    if (task.checked) return;
    const result = gradeNow();
    task.submit(result, Object.fromEntries(result.pairs.map((pair) => [pair.playerId, pair.at])));
  }

  function show() {
    if (task.checked) return;
    const result = gradeNow();
    task.show(result, Object.fromEntries(result.pairs.map((pair) => [pair.playerId, pair.at])));
  }

  return (
    <div
      data-arrange-shape={JSON.stringify(driver)}
      data-answer-state={driver.answerState}
      data-version="text"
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
        positions={positions}
        result={task.state.result}
        onOrientation={setOrientation}
      />
      <SceneLegend scene={scene} answerGlyphs={answerGlyphsOnScreen(task.state.result)} />
      <table data-shape-table="" className="w-full border-collapse text-body">
        <caption className="sr-only">
          {zoneItem
            ? "Players to place, with the zone each one plays in"
            : "Players to place, with the grid cell each one stands in"}
        </caption>
        <thead>
          <tr className="text-left text-label">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Player
            </th>
            <th scope="col" className="px-2 py-2 font-semibold">
              {zoneItem ? "Zone" : "Grid cell"}
            </th>
          </tr>
        </thead>
        <tbody>
          {item.players.map((player) => (
            <tr
              key={player.id}
              data-shape-row={player.id}
              className="border-t border-control-border"
            >
              <th scope="row" className="py-2 pr-4 text-left font-normal">
                {player.label}
              </th>
              <td className="px-2 py-2">
                {zoneItem ? (
                  <Select
                    label="Zone"
                    hideLabel
                    options={(item.zones ?? []).map((z) => ({ value: z.id, label: z.label }))}
                    placeholder="Choose a zone"
                    disabled={task.checked}
                    onValueChange={(value) =>
                      setZonesChosen((prev) => ({ ...prev, [player.id]: value }))
                    }
                  />
                ) : (
                  <Select
                    label={`${player.label}, grid cell`}
                    hideLabel
                    options={OPTIONS}
                    groups={GROUPS}
                    placeholder="Choose a cell"
                    disabled={task.checked}
                    onValueChange={(value) =>
                      setCells((prev) => ({ ...prev, [player.id]: parseCell(value) }))
                    }
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {task.checked ? null : review ? (
        <ReviewButtons checkLabel={CHECK_SHAPE} onCheck={check} onShow={show} />
      ) : (
        <Button variant="primary" onClick={check} className="self-start">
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
