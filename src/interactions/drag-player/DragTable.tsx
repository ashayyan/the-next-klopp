// The text version of `drag-player` (05-UI-SPEC "Registered interactions"): a table of the movable
// players with number inputs for x and y in metres, each change announced. The board above shows
// where the players stand, but it is a still picture: the table is the control. Done when the target
// player's typed position is inside the target zone, as in the main version.
import { NumberInput } from "../../ui/Field.tsx";
import type { DragPlayerProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { BoardStage, useBoard } from "./DragPlayer.tsx";

const X_MAX = 105;
const Y_MAX = 68;

/** The inputs' bounds: the pitch itself (the pointer may also drop a player in the run-off). */
export const TABLE_BOUNDS = { x: { min: 0, max: X_MAX }, y: { min: 0, max: Y_MAX } } as const;

/** A typed value kept on the pitch: null (cleared text) is no change, others are clamped. */
export function clampTyped(value: number | null, axis: "x" | "y"): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  const { min, max } = TABLE_BOUNDS[axis];
  return Math.min(max, Math.max(min, Math.round(value * 10) / 10));
}

export interface DragTableViewProps {
  players: DragPlayerProps["players"];
  positions: Readonly<Record<string, { x: number; y: number }>>;
  onChange: (id: string, axis: "x" | "y", value: number | null) => void;
}

/** The table in one state; DragTableScreen holds the positions. */
export function DragTableView({ players, positions, onChange }: DragTableViewProps) {
  return (
    <table data-drag-table="" className="w-full border-collapse text-body">
      <caption className="sr-only">Players you can move, with their position in metres</caption>
      <thead>
        <tr className="text-left text-label">
          <th scope="col" className="py-2 pr-4 font-semibold">
            Player
          </th>
          <th scope="col" className="px-2 py-2 font-semibold">
            x (metres)
          </th>
          <th scope="col" className="px-2 py-2 font-semibold">
            y (metres)
          </th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => {
          const at = positions[player.id] ?? { x: player.x, y: player.y };
          return (
            <tr
              key={player.id}
              data-drag-row={player.id}
              className="border-t border-control-border"
            >
              <th scope="row" className="py-2 pr-4 text-left font-normal">
                {player.label}
              </th>
              <td className="px-2 py-2">
                <NumberInput
                  label={<span className="sr-only">{`${player.label}, x in metres`}</span>}
                  value={at.x}
                  min={TABLE_BOUNDS.x.min}
                  max={TABLE_BOUNDS.x.max}
                  step={1}
                  onValueChange={(value) => onChange(player.id, "x", value)}
                />
              </td>
              <td className="px-2 py-2">
                <NumberInput
                  label={<span className="sr-only">{`${player.label}, y in metres`}</span>}
                  value={at.y}
                  min={TABLE_BOUNDS.y.min}
                  max={TABLE_BOUNDS.y.max}
                  step={1}
                  onValueChange={(value) => onChange(player.id, "y", value)}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function DragTableScreen({
  props,
  onDone,
}: InteractionComponentProps<DragPlayerProps>) {
  const board = useBoard(props, onDone);
  return (
    <div
      data-drag-player=""
      data-done={board.done ? "true" : undefined}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      <BoardStage scene={board.scene} positions={board.positions} draggable={false} />
      <DragTableView
        players={props.players}
        positions={board.positions}
        onChange={(id, axis, value) => {
          const typed = clampTyped(value, axis);
          const now = board.positions[id];
          const origin = props.players.find((p) => p.id === id);
          if (typed === null || !now || !origin) return;
          board.settle(id, axis === "x" ? { x: typed, y: now.y } : { x: now.x, y: typed });
        }}
      />
      <p data-interaction-readout role="status" aria-live="polite" className="text-label">
        {board.message}
      </p>
    </div>
  );
}
