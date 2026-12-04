// The frozen frame of a `pick-player` question and the reveal moment of every Level 1 kind (08-11,
// UI-SPEC "Watch Gym player" items 4 and 6, 08-RESEARCH Pitfall 7). Event-data frames hold two or
// three positions each (the actor, the ball, the previous actor), so the panel's frame is derived:
// each team-A player at the start of their last event at or before the question moment, labelled
// "Positions at their last touch". The reveal moves the clip clock to the question moment and traces
// the key event there. Pure: no React or DOM; the panel, the player, the tests and the oracle share it.
import type { Attack } from "../interactions/tap-pitch/cells.ts";
import { cellOf } from "../interactions/tap-pitch/cells.ts";
import type { Pt } from "../pitch/view.ts";
import type { Scene, SceneEntity, SceneEvent } from "../scene/schema.ts";
import type { MissionAnswer } from "../schemas/watchGym.ts";

/** The Label under the frozen frame. */
export const FROZEN_LABEL = "Positions at their last touch";

/** The chip on the frozen frame: "Frozen at {t} s", one decimal like the clip readout. */
export function frozenChipText(t: number): string {
  return `Frozen at ${t.toFixed(1)} s`;
}

/** One disc of the frozen frame: the entity, where its last event started and when. */
export interface FramePosition {
  id: string;
  x: number;
  y: number;
  /** Time of the event the position comes from. */
  t: number;
}

/**
 * Each team-A player (or goalkeeper) with an event at or before `at`, at the start of their last such
 * event, in the scene's entity order. Players with no event yet, the ball and team B are left out.
 */
export function framePositions(
  scene: Pick<Scene, "teams" | "entities" | "events">,
  at: number,
): FramePosition[] {
  const sideA = new Set(scene.teams.filter((t) => t.side === "a").map((t) => t.id));
  const last = new Map<string, SceneEvent>();
  for (const event of scene.events) {
    if (event.t > at || !event.player) continue;
    const seen = last.get(event.player);
    if (!seen || event.t >= seen.t) last.set(event.player, event);
  }
  const out: FramePosition[] = [];
  for (const entity of scene.entities) {
    if (entity.type === "ball" || !entity.team || !sideA.has(entity.team)) continue;
    const event = last.get(entity.id);
    if (event) out.push({ id: entity.id, x: event.start.x, y: event.start.y, t: event.t });
  }
  return out;
}

/** The disc nearest `p` within `reachM` metres (a tap's hit test), or null. A tie keeps frame order. */
export function nearestPosition(
  frame: readonly FramePosition[],
  p: Pt,
  reachM: number,
): string | null {
  let best: string | null = null;
  let bestDistance = reachM;
  for (const pos of frame) {
    const d = Math.hypot(pos.x - p.x, pos.y - p.y);
    if (d < bestDistance || (best === null && d <= reachM)) {
      best = pos.id;
      bestDistance = d;
    }
  }
  return best;
}

/** How the reveal and the Text version name a player: the name, else the label, else the id. */
export function playerLabel(entity: SceneEntity): string {
  return entity.name ?? entity.label ?? entity.id;
}

/** The moment the reveal moves the clip to, and the event it traces (null: nothing to trace). */
export interface RevealMoment {
  t: number;
  event: SceneEvent | null;
}

const clamp = (t: number, [from, to]: readonly [number, number]) => Math.min(to, Math.max(from, t));

/**
 * The question moment of an answer and its key event:
 * - `pick-player`: `at` (kept inside the window) and the answer player's last event at or before it;
 * - `tap-point`: the event in the window that starts nearest the spot, within the tolerance (the
 *   earlier one on a tie), at its own time;
 * - `pick-zone`: the first event in the window that starts in an answer cell, at its own time.
 * Null when no event matches, or for a `choice` answer: the clock then stays where it is.
 */
export function revealMoment(
  scene: Pick<Scene, "events">,
  answer: MissionAnswer,
  window: readonly [number, number],
): RevealMoment | null {
  const [from, to] = window;
  const inWindow = scene.events.filter((e) => e.t >= from && e.t <= to);
  switch (answer.kind) {
    case "pick-player": {
      let event: SceneEvent | null = null;
      for (const e of scene.events) {
        if (e.player === answer.entity && e.t <= answer.at && (!event || e.t >= event.t)) event = e;
      }
      return { t: clamp(answer.at, window), event };
    }
    case "tap-point": {
      let best: SceneEvent | null = null;
      let bestDistance = answer.tolerance;
      for (const e of inWindow) {
        const d = Math.hypot(e.start.x - answer.x, e.start.y - answer.y);
        if (d < bestDistance || (best === null && d <= answer.tolerance)) {
          best = e;
          bestDistance = d;
        }
      }
      return best ? { t: best.t, event: best } : null;
    }
    case "pick-zone": {
      const attack: Attack = answer.attack ?? "plus-x";
      const cells = new Set(answer.cells);
      const event = inWindow.find((e) => {
        const c = cellOf(e.start, attack);
        return cells.has(`c${c.col}-r${c.row}`);
      });
      return event ? { t: event.t, event } : null;
    }
    case "choice":
      return null;
  }
}
