// `caseAtEvent` (08.1-13): the model's PositionCase input read from an authored scene at one of
// its events — the ball and the opposing team's positions (goalkeeper included) at the event's
// time, the named attacker's position, all in the model's integer decimetres. Pure, no React:
// the component, the validator and the oracle all read the Law's answer through this one helper,
// so a scene that drifts from the Law fails validation instead of teaching wrong (T-08.1-24).
// Null for an unknown event or attacker, or a scene that cannot answer — never a throw.
import { createSampler } from "../../scene/playback/sample.ts";
import type { Scene } from "../../scene/schema.ts";
import { lineX, positionVerdict, toDm } from "./model.ts";

export interface SceneCase {
  attackerDm: number;
  ballDm: number;
  opponentsDm: number[];
  lineDm: number;
}

export function caseAtTime(scene: Scene, attackerId: string, t: number): SceneCase | null {
  const attackerEntity = scene.entities.find((e) => e.id === attackerId);
  if (!attackerEntity?.team) return null;
  const sample = createSampler(scene)(t, "stepped");
  const attacker = sample.entities.find((e) => e.id === attackerId);
  const ballEntity = scene.entities.find((e) => e.type === "ball");
  const ball = ballEntity ? sample.entities.find((e) => e.id === ballEntity.id) : undefined;
  if (!attacker || !ball) return null;
  const opponentsDm = scene.entities
    .filter((e) => e.type !== "ball" && e.team && e.team !== attackerEntity.team)
    .map((e) => sample.entities.find((s) => s.id === e.id))
    .filter((p) => p !== undefined)
    .map((p) => toDm(p.x));
  if (opponentsDm.length < 2) return null;
  const attackerDm = toDm(attacker.x);
  const ballDm = toDm(ball.x);
  const lineDm = lineX({ ballDm, opponentsDm });
  return { attackerDm, ballDm, opponentsDm, lineDm };
}

export function caseAtEvent(scene: Scene, attackerId: string, eventId: string): SceneCase | null {
  const event = scene.events.find((e) => e.id === eventId);
  return event ? caseAtTime(scene, attackerId, event.t) : null;
}

/** The PositionCase the model returns for the scene at the event, or null when it cannot answer. */
export function verdictAtEvent(
  scene: Scene,
  attackerId: string,
  eventId: string,
): ReturnType<typeof positionVerdict> | null {
  const input = caseAtEvent(scene, attackerId, eventId);
  if (!input) return null;
  return positionVerdict(input);
}
