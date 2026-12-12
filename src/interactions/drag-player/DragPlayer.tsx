// `drag-player` (05-UI-SPEC "Registered interactions"): a small board with the movable players and a
// target zone drawn on it. The learner drags the target player into the zone with the Phase 3 drag
// hook (pointer capture; arrow keys nudge 1 m and Shift+arrow 5 m, in SceneLayer's DraggableHandle).
// Done when the target player has settled inside the zone: after a drop, a settled run of nudges, or
// a typed value in the text version (DragTable.tsx, which shares the board and the rules below).
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation, type Pt } from "../../pitch/view.ts";
import type { Scene, SceneEntity } from "../../scene/schema.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { DragPlayerProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

const PITCH = { length: 105, width: 68 } as const;
const BOARD_TEAMS = {
  a: { id: "team-a", name: "Team A", attack: "ltr" },
  b: { id: "team-b", name: "Team B", attack: "rtl" },
} as const;

type Zone = DragPlayerProps["target"]["zone"];

/** True when `p` lies inside `zone` (edges count as inside). */
export function insideZone(p: Pt, zone: Zone): boolean {
  const [x0, y0, x1, y1] = zone;
  return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
}

/** The disc text of a player: the first letters of up to two words of the label, upper case. */
export function initialsOf(label: string): string {
  return label
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/** "Striker moved to x 90.0 m, y 34.0 m." plus a line when the target player is in the zone. */
export function moveAnnouncement(
  props: DragPlayerProps,
  id: string,
  p: Pt,
  settled: Readonly<Record<string, Pt>>,
): string {
  const label = props.players.find((player) => player.id === id)?.label ?? id;
  const base = `${label} moved to x ${p.x.toFixed(1)} m, y ${p.y.toFixed(1)} m.`;
  const target = settled[props.target.player];
  const mover = props.players.find((player) => player.id === props.target.player);
  if (id === props.target.player && target && insideZone(target, props.target.zone) && mover) {
    return `${base} ${mover.label} is in ${props.target.label}.`;
  }
  return base;
}

/** The start positions of the players and the fixed ball, canonical metres. */
export function startPositions(props: DragPlayerProps): Record<string, Pt> {
  const positions = Object.fromEntries(props.players.map((p) => [p.id, { x: p.x, y: p.y }]));
  if (props.ball) positions.ball = props.ball;
  return positions;
}

/** The board as a Scene (kind "board"): the players on one frame and the target zone as an annotation. */
export function boardScene(props: DragPlayerProps): Scene {
  const sides = [...new Set(props.players.map((p) => p.team))].sort();
  const [x0, y0, x1, y1] = props.target.zone;
  return {
    id: "drag-player-board",
    schemaVersion: 1,
    kind: "board",
    label: `Board with ${props.players.length === 1 ? "one player" : `${props.players.length} players`} and the zone “${props.target.label}”`,
    pitch: { ...PITCH },
    teams: sides.map((side) => ({
      id: BOARD_TEAMS[side].id,
      name: BOARD_TEAMS[side].name,
      side,
      attack: { "1": BOARD_TEAMS[side].attack },
    })),
    entities: [
      ...props.players.map((p) => ({
        id: p.id,
        type: "player" as const,
        team: BOARD_TEAMS[p.team].id,
        name: p.label,
        label: initialsOf(p.label),
      })),
      ...(props.ball ? [{ id: "ball", type: "ball" as const }] : []),
    ],
    frames: [{ t: 0, positions: startPositions(props) }],
    events: [],
    annotations: [
      {
        id: "target-zone",
        type: "zone",
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x1, y: y1 },
          { x: x0, y: y1 },
        ],
        label: props.target.label,
      },
    ],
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

export interface BoardStageProps {
  scene: Scene;
  positions: Readonly<Record<string, Pt>>;
  /** Drag and arrow keys on the players (main version) or a still board (text version). */
  draggable: boolean;
  onMove?: (id: string, p: Pt) => void;
  onEnd?: (id: string, p: Pt) => void;
}

/** The pitch with the board, the source line is not needed (authored scene); the legend follows. */
export function BoardStage({ scene, positions, draggable, onMove, onEnd }: BoardStageProps) {
  const [stageRef, width] = useStageWidth(720);
  const ballAt = scene.entities.some((e) => e.type === "ball")
    ? scene.frames[0]?.positions.ball
    : undefined;
  return (
    <>
      <div ref={stageRef} data-drag-board="" className="flex min-w-0 flex-col gap-2">
        <Pitch
          title={scene.label}
          desc={describeScene(scene)}
          orientation={autoOrientation(width)}
          length={scene.pitch.length}
          width={scene.pitch.width}
          interactive={draggable}
        >
          <SceneLayer
            scene={scene}
            t={0}
            mode="stepped"
            positions={positions}
            draggable={draggable ? isPlayer : undefined}
            onEntityMove={onMove}
            onEntityEnd={onEnd}
          />
        </Pitch>
        {ballAt ? <p className="sr-only">{`Ball at x ${ballAt.x} m, y ${ballAt.y} m.`}</p> : null}
      </div>
      <SceneLegend scene={scene} />
    </>
  );
}

/** What both versions hold: where each player is, where each last settled, the readout and done. */
export function useBoard(props: DragPlayerProps, onDone: () => void) {
  const scene = useMemo(() => boardScene(props), [props]);
  const [positions, setPositions] = useState<Record<string, Pt>>(() => startPositions(props));
  const [settled, setSettled] = useState<Record<string, Pt>>(() => startPositions(props));
  const [message, setMessage] = useState("");
  const called = useRef(false);
  const target = settled[props.target.player];
  const done = target !== undefined && insideZone(target, props.target.zone);

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  return {
    scene,
    positions,
    done,
    message,
    /** A drag or nudge in progress: the player follows, nothing is announced or checked yet. */
    move(id: string, p: Pt) {
      setPositions((prev) => ({ ...prev, [id]: p }));
    },
    /** A drop, a settled run of nudges or a typed value: the position counts. */
    settle(id: string, p: Pt) {
      const nextSettled = { ...settled, [id]: p };
      setPositions((prev) => ({ ...prev, [id]: p }));
      setSettled(nextSettled);
      setMessage(moveAnnouncement(props, id, p, nextSettled));
    },
  };
}

export default function DragPlayer({ props, onDone }: InteractionComponentProps<DragPlayerProps>) {
  const board = useBoard(props, onDone);
  return (
    <div
      data-drag-player=""
      data-done={board.done ? "true" : undefined}
      className="flex w-full min-w-0 flex-col gap-2"
    >
      <BoardStage
        scene={board.scene}
        positions={board.positions}
        draggable
        onMove={board.move}
        onEnd={board.settle}
      />
      <p
        data-interaction-readout
        role="status"
        aria-live="polite"
        className="font-mono text-label tabular-nums"
      >
        {board.message}
      </p>
    </div>
  );
}
