// Pure core of the `offside-line` interaction. No React and no DOM: the component, figures,
// authored-scene checks and walker oracle all import these functions, so Law 11 thresholds live once.
//
// Values are stated by the IFAB Laws of the Game 2026/27, Law 11 (PDF pp.108-109), as quoted in
// 08.1-RESEARCH.md "Verified Law and handbook facts". Coordinates are integer decimetres on the
// canonical pitch: team A attacks right, the opponents' goal line is x = 1050 dm and halfway is
// x = 525 dm. Erasable TypeScript only.

export const SNAP_DM = 1;
export const LEVEL_BAND_DM = 1;
export const ANNOUNCE_DEBOUNCE_MS = 400;
export const HALFWAY_DM = 525;
export const GOAL_LINE_DM = 1050;
export const CLAMP_DM = { min: 400, max: 1040 } as const;

export const LAW_QUOTES = {
  notAnOffence: "It is not an offence to be in an offside position.",
  position:
    "A player is in an offside position if: any part of the head, body or feet is in the opponents' half (excluding the halfway line) and any part of the head, body or feet is nearer to the opponents' goal line than both the ball and the second-last opponent",
  arms: "The hands and arms of all players, including the goalkeepers, are not considered. For the purposes of determining offside, the upper boundary of the arm is in line with the bottom of the armpit.",
  level:
    "A player is not in an offside position if level with the: second-last opponent or last two opponents",
  firstContact:
    "*The first point of contact of the `play' or `touch' of the ball should be used; however, when the ball is thrown by the goalkeeper, the last point of contact should be used.",
  activePlay:
    "A player in an offside position at the moment the ball is played or touched* by a team-mate is only penalised on becoming involved in active play by: interfering with play by playing or touching a ball passed or touched by a team-mate or interfering with an opponent by: preventing an opponent from playing or being able to play the ball by clearly obstructing the opponent's line of vision or challenging an opponent for the ball or clearly attempting to play a ball which is close when this action impacts on an opponent or making an obvious action which clearly impacts on the ability of an opponent to play the ball or gaining an advantage by playing the ball or interfering with an opponent",
  deliberatePlay:
    "A player in an offside position receiving the ball from an opponent who deliberately played* the ball, including by deliberate handball, is not considered to have gained an advantage, unless it was a deliberate save by any opponent.",
  inaccurateDeliberatePlay:
    "If the pass, attempt to gain possession or clearance by the player in control of the ball is inaccurate or unsuccessful, this does not negate the fact that the player ‘deliberately played’ the ball.",
  noOffenceRestart:
    "There is no offside offence if a player receives the ball directly from: a goal kick, a throw-in or a corner kick",
} as const;

export const SANCTION =
  "If an offside offence occurs, the referee awards an indirect free kick where the offence occurred, including if it is in the player's own half of the field of play.";

export type Restart = "throw-in" | "goal-kick" | "corner";

export type PositionCase =
  | "in-own-half"
  | "not-ahead-of-ball"
  | "level"
  | "short"
  | "offside-position"
  | "restart-no-offence";

export interface LineInput {
  ballDm: number;
  opponentsDm: readonly number[];
}

export interface PositionInput extends LineInput {
  attackerDm: number;
  restart?: Restart | null;
  armDm?: number | null;
}

export interface PositionDetail {
  positionCase: PositionCase;
  lineDm: number;
  distanceDm: number;
  armOnly: boolean;
}

export type Involvement =
  | "stays-out"
  | "plays-ball"
  | "blocks-view"
  | "rebound"
  | "deliberate-save"
  | "deliberate-play"
  | "unsuccessful-deliberate-play"
  | "restart";

export type OffenceReason =
  | "onside"
  | "position-only"
  | "interfering-with-play"
  | "interfering-with-opponent"
  | "gaining-advantage"
  | "deliberate-play-resets"
  | "restart";

export interface OffenceResult {
  offence: boolean;
  reason: OffenceReason;
}

export type JudgeVerdict = "onside" | "offside-position-only" | "offside-offence";

export interface OffenceChoice {
  id: string;
  label: string;
  involvement: Involvement;
}

export const OFFENCE_CHOICES: readonly OffenceChoice[] = [
  { id: "stays-out", label: "Stays out of it", involvement: "stays-out" },
  { id: "plays-ball", label: "Plays the ball", involvement: "plays-ball" },
  { id: "blocks-view", label: "Blocks the goalkeeper’s view", involvement: "blocks-view" },
  { id: "rebound", label: "Plays a rebound off the post", involvement: "rebound" },
  {
    id: "deliberate-play",
    label: "Receives a defender’s deliberate pass",
    involvement: "deliberate-play",
  },
  {
    id: "restart",
    label: "Receives it straight from a throw-in",
    involvement: "restart",
  },
];

/** Convert metres at the UI edge to the model's integer decimetres. */
export function toDm(metres: number): number {
  return Math.round((metres * 10) / SNAP_DM) * SNAP_DM;
}

/** Convert integer decimetres back to metres for presentation. */
export function fromDm(dm: number): number {
  return dm / 10;
}

/**
 * The offside line x: the nearer-to-goal of the ball and the second-last opponent. Opponents are
 * sorted by x, so the goalkeeper is counted exactly like any other opponent.
 */
export function lineX({ ballDm, opponentsDm }: LineInput): number {
  const ordered = [...opponentsDm].sort((a, b) => b - a);
  const secondLast = ordered[1];
  if (secondLast === undefined) throw new TypeError("lineX needs at least two opponents");
  return Math.max(ballDm, secondLast);
}

/** Signed attacker distance from the offside line in decimetres; positive is toward goal. */
export function signedDistance(input: PositionInput): number {
  return input.attackerDm - lineX(input);
}

/** The full position read-out for one frozen frame. */
export function positionDetail(input: PositionInput): PositionDetail {
  const lineDm = lineX(input);
  const distanceDm = input.attackerDm - lineDm;
  let positionCase: PositionCase;

  if (input.attackerDm <= HALFWAY_DM) {
    positionCase = "in-own-half";
  } else if (input.attackerDm <= input.ballDm) {
    positionCase = "not-ahead-of-ball";
  } else if (distanceDm === 0) {
    positionCase = "level";
  } else if (distanceDm < 0) {
    positionCase = "short";
  } else {
    positionCase = "offside-position";
  }

  const bodyCase = positionCase;
  if (positionCase === "offside-position" && input.restart) positionCase = "restart-no-offence";

  return {
    positionCase,
    lineDm,
    distanceDm,
    armOnly:
      input.armDm != null && (bodyCase === "level" || bodyCase === "short") && input.armDm > lineDm,
  };
}

/** The Law-order position case for one frozen frame. */
export function positionVerdict(input: PositionInput): PositionCase {
  return positionDetail(input).positionCase;
}

/** Keep the attacker inside the interaction lane, clamped in integer decimetres. */
export function clampAttacker(attackerDm: number): number {
  const rounded = Math.round(attackerDm);
  return Math.min(CLAMP_DM.max, Math.max(CLAMP_DM.min, rounded));
}

export interface NudgeModifiers {
  shiftKey?: boolean;
}

/** Keyboard movement for the attacker: arrows 0.1 m, Shift 1 m, Page keys 10 m. */
export function nudge(attackerDm: number, key: string, modifiers: NudgeModifiers = {}): number {
  if (key === "Home") return CLAMP_DM.min;
  if (key === "End") return CLAMP_DM.max;

  const large = key === "PageUp" || key === "PageDown";
  const step = large ? 100 : modifiers.shiftKey ? 10 : SNAP_DM;
  const direction =
    key === "ArrowRight" || key === "ArrowUp" || key === "PageUp"
      ? 1
      : key === "ArrowLeft" || key === "ArrowDown" || key === "PageDown"
        ? -1
        : 0;
  return clampAttacker(attackerDm + direction * step);
}

export interface OffsidePreset extends PositionInput {
  defenderX: number;
  ballX: number;
}

const keeperAndDefender = [1040, 800] as const;

export const PRESETS = {
  level: {
    attackerDm: 800,
    ballDm: 600,
    opponentsDm: keeperAndDefender,
    defenderX: 80,
    ballX: 60,
    restart: null,
  },
  ahead: {
    attackerDm: 813,
    ballDm: 600,
    opponentsDm: keeperAndDefender,
    defenderX: 80,
    ballX: 60,
    restart: null,
  },
  "not-ahead-of-ball": {
    attackerDm: 850,
    ballDm: 900,
    opponentsDm: keeperAndDefender,
    defenderX: 80,
    ballX: 90,
    restart: null,
  },
  "own-half": {
    attackerDm: 500,
    ballDm: 600,
    opponentsDm: keeperAndDefender,
    defenderX: 80,
    ballX: 60,
    restart: null,
  },
  restart: {
    attackerDm: 813,
    ballDm: 600,
    opponentsDm: keeperAndDefender,
    defenderX: 80,
    ballX: 60,
    restart: null,
  },
  free: {
    attackerDm: 813,
    ballDm: 600,
    opponentsDm: keeperAndDefender,
    defenderX: 80,
    ballX: 60,
    restart: null,
  },
} as const satisfies Record<string, OffsidePreset>;

/** Whether an attacker in an offside position commits an offside offence. */
export function offenceOf(positionCase: PositionCase, involvement: Involvement): OffenceResult {
  if (
    positionCase === "restart-no-offence" ||
    (positionCase === "offside-position" && involvement === "restart")
  ) {
    return { offence: false, reason: "restart" };
  }
  if (positionCase !== "offside-position") return { offence: false, reason: "onside" };

  switch (involvement) {
    case "plays-ball":
      return { offence: true, reason: "interfering-with-play" };
    case "blocks-view":
      return { offence: true, reason: "interfering-with-opponent" };
    case "rebound":
    case "deliberate-save":
      return { offence: true, reason: "gaining-advantage" };
    case "deliberate-play":
    case "unsuccessful-deliberate-play":
      return { offence: false, reason: "deliberate-play-resets" };
    case "stays-out":
      return { offence: false, reason: "position-only" };
    case "restart":
      return { offence: false, reason: "restart" };
  }
}

/** The chapter-assessment answer for a frozen frame and the attacker's next action. */
export function judgeVerdict(positionCase: PositionCase, involvement: Involvement): JudgeVerdict {
  if (positionCase !== "offside-position" && positionCase !== "restart-no-offence") return "onside";
  return offenceOf(positionCase, involvement).offence ? "offside-offence" : "offside-position-only";
}
