// Law 11 thresholds are pinned from the 2026/27 IFAB text quoted in 08.1-RESEARCH.md.
// The quotes are test data so a rounded threshold or a wrong edition cannot pass silently.
import { describe, expect, it } from "vitest";
import {
  CLAMP_DM,
  clampAttacker,
  fromDm,
  GOAL_LINE_DM,
  HALFWAY_DM,
  judgeVerdict,
  LAW_QUOTES,
  LEVEL_BAND_DM,
  lineX,
  nudge,
  OFFENCE_CHOICES,
  offenceOf,
  PRESETS,
  positionDetail,
  positionVerdict,
  SANCTION,
  SNAP_DM,
  signedDistance,
  toDm,
} from "./model.ts";

const KEEPER_LINE = [1040, 800] as const;
const base = { ballDm: 600, opponentsDm: KEEPER_LINE };

describe("Law 11 source strings", () => {
  it("quotes the position definition verbatim", () => {
    expect(LAW_QUOTES.position).toBe(
      "A player is in an offside position if: any part of the head, body or feet is in the opponents' half (excluding the halfway line) and any part of the head, body or feet is nearer to the opponents' goal line than both the ball and the second-last opponent",
    );
  });

  it("quotes the level, arms and not-an-offence lines verbatim", () => {
    expect(LAW_QUOTES.notAnOffence).toBe("It is not an offence to be in an offside position.");
    expect(LAW_QUOTES.level).toBe(
      "A player is not in an offside position if level with the: second-last opponent or last two opponents",
    );
    expect(LAW_QUOTES.arms).toBe(
      "The hands and arms of all players, including the goalkeepers, are not considered. For the purposes of determining offside, the upper boundary of the arm is in line with the bottom of the armpit.",
    );
  });

  it("quotes the active-play, deliberate-play and restart lines", () => {
    expect(LAW_QUOTES.activePlay).toContain(
      "interfering with play by playing or touching a ball passed or touched by a team-mate",
    );
    expect(LAW_QUOTES.activePlay).toContain(
      "preventing an opponent from playing or being able to play the ball by clearly obstructing the opponent's line of vision",
    );
    expect(LAW_QUOTES.activePlay).toContain(
      "gaining an advantage by playing the ball or interfering with an opponent",
    );
    expect(LAW_QUOTES.deliberatePlay).toBe(
      "A player in an offside position receiving the ball from an opponent who deliberately played* the ball, including by deliberate handball, is not considered to have gained an advantage, unless it was a deliberate save by any opponent.",
    );
    expect(LAW_QUOTES.inaccurateDeliberatePlay).toBe(
      "If the pass, attempt to gain possession or clearance by the player in control of the ball is inaccurate or unsuccessful, this does not negate the fact that the player ‘deliberately played’ the ball.",
    );
    expect(LAW_QUOTES.noOffenceRestart).toBe(
      "There is no offside offence if a player receives the ball directly from: a goal kick, a throw-in or a corner kick",
    );
  });
});

describe("constants and conversion", () => {
  it("uses integer decimetres and the locked pitch values", () => {
    expect([SNAP_DM, LEVEL_BAND_DM, HALFWAY_DM, GOAL_LINE_DM]).toEqual([1, 1, 525, 1050]);
    expect(CLAMP_DM).toEqual({ min: 400, max: 1040 });
    expect(toDm(52.5)).toBe(525);
    expect(toDm(80)).toBe(800);
    expect(toDm(80.04)).toBe(800);
    expect(toDm(80.05)).toBe(801);
    expect(fromDm(813)).toBe(81.3);
  });
});

describe("lineX", () => {
  it("is the nearer-to-goal of the ball x and second-last opponent x", () => {
    expect(lineX({ ballDm: 600, opponentsDm: [1040, 800] })).toBe(800);
    expect(lineX({ ballDm: 900, opponentsDm: [1040, 800] })).toBe(900);
  });

  it("counts the goalkeeper as an opponent when the keeper is off the goal line", () => {
    expect(lineX({ ballDm: 600, opponentsDm: [700, 800, 760] })).toBe(760);
    expect(lineX({ ballDm: 600, opponentsDm: [1040, 800, 760] })).toBe(800);
  });
});

describe("positionVerdict", () => {
  it("treats the halfway line as own half and flips at +1 dm", () => {
    expect(positionVerdict({ ...base, attackerDm: 525 })).toBe("in-own-half");
    expect(positionVerdict({ ...base, attackerDm: 526 })).not.toBe("in-own-half");
  });

  it("uses strict nearer-than comparisons against the ball", () => {
    const input = { ballDm: 800, opponentsDm: [1040, 700] };
    expect(positionVerdict({ ...input, attackerDm: 800 })).toBe("not-ahead-of-ball");
    expect(positionVerdict({ ...input, attackerDm: 801 })).not.toBe("not-ahead-of-ball");
  });

  it("flips level, short and offside position at +/-1 dm", () => {
    expect(signedDistance({ ...base, attackerDm: 800 })).toBe(0);
    expect(positionVerdict({ ...base, attackerDm: 800 })).toBe("level");
    expect(positionVerdict({ ...base, attackerDm: 799 })).toBe("short");
    expect(positionVerdict({ ...base, attackerDm: 801 })).toBe("offside-position");
  });

  it("checks the cases in Law order", () => {
    expect(positionVerdict({ ...base, attackerDm: 520 })).toBe("in-own-half");
    expect(positionVerdict({ ballDm: 850, opponentsDm: [1040, 800], attackerDm: 830 })).toBe(
      "not-ahead-of-ball",
    );
    expect(positionVerdict({ ...base, attackerDm: 800 })).toBe("level");
    expect(positionVerdict({ ...base, attackerDm: 790 })).toBe("short");
    expect(positionVerdict({ ...base, attackerDm: 810 })).toBe("offside-position");
  });

  it("overrides only an offside position for a direct restart", () => {
    const input = { ...base, attackerDm: 810 };
    expect(positionVerdict({ ...input, restart: "throw-in" })).toBe("restart-no-offence");
    expect(positionVerdict({ ...input, restart: "goal-kick" })).toBe("restart-no-offence");
    expect(positionVerdict({ ...input, restart: "corner" })).toBe("restart-no-offence");
    expect(positionVerdict(input)).toBe("offside-position");
    expect(positionVerdict({ ...base, attackerDm: 800, restart: "throw-in" })).toBe("level");
  });

  it("never counts an arm past the line when the scoring body is level or short", () => {
    expect(positionDetail({ ...base, attackerDm: 800, armDm: 801 }).armOnly).toBe(true);
    expect(positionDetail({ ...base, attackerDm: 799, armDm: 810 }).armOnly).toBe(true);
    expect(positionDetail({ ...base, attackerDm: 801, armDm: 810 }).armOnly).toBe(false);
  });
});

describe("PRESETS", () => {
  it("starts each step on the verdict its name teaches", () => {
    expect(positionVerdict(PRESETS.level)).toBe("level");
    expect(positionVerdict(PRESETS.ahead)).toBe("offside-position");
    expect(positionVerdict(PRESETS["not-ahead-of-ball"])).toBe("not-ahead-of-ball");
    expect(positionVerdict(PRESETS["own-half"])).toBe("in-own-half");
    expect(positionVerdict(PRESETS.restart)).toBe("restart-no-offence");
    expect(positionVerdict(PRESETS.free)).toBe("offside-position");
  });

  it("uses the default defender at 80 m, ball at 60 m and a goalkeeper near the line", () => {
    for (const preset of Object.values(PRESETS)) {
      expect(preset.defenderX).toBe(80);
      expect(preset.opponentsDm).toContain(1040);
    }
    for (const id of ["level", "ahead", "own-half", "restart", "free"] as const) {
      expect(PRESETS[id].ballX).toBe(60);
    }
    expect(PRESETS["not-ahead-of-ball"].ballX).toBe(90);
    for (const preset of Object.values(PRESETS)) {
      expect(preset.ballDm).toBe(toDm(preset.ballX));
      expect(preset.opponentsDm).toContain(toDm(preset.defenderX));
    }
  });
});

describe("nudge and clampAttacker", () => {
  it("uses 0.1 m arrows, 1 m with Shift and 10 m with Page keys", () => {
    expect(nudge(800, "ArrowRight")).toBe(801);
    expect(nudge(800, "ArrowUp")).toBe(801);
    expect(nudge(800, "ArrowLeft")).toBe(799);
    expect(nudge(800, "ArrowDown")).toBe(799);
    expect(nudge(800, "ArrowRight", { shiftKey: true })).toBe(810);
    expect(nudge(800, "ArrowLeft", { shiftKey: true })).toBe(790);
    expect(nudge(800, "PageUp")).toBe(900);
    expect(nudge(800, "PageDown")).toBe(700);
    expect(nudge(800, "Home")).toBe(400);
    expect(nudge(800, "End")).toBe(1040);
  });

  it("clamps the attacker lane at 40 to 104 m", () => {
    expect(clampAttacker(399)).toBe(400);
    expect(clampAttacker(1041)).toBe(1040);
    expect(nudge(1040, "ArrowRight")).toBe(1040);
    expect(nudge(400, "ArrowLeft")).toBe(400);
  });
});

describe("offenceOf", () => {
  it("does not penalise an attacker who stays out of active play", () => {
    expect(offenceOf("offside-position", "stays-out")).toEqual({
      offence: false,
      reason: "position-only",
    });
  });

  it("names the three ways to commit the offence", () => {
    expect(offenceOf("offside-position", "plays-ball")).toEqual({
      offence: true,
      reason: "interfering-with-play",
    });
    expect(offenceOf("offside-position", "blocks-view")).toEqual({
      offence: true,
      reason: "interfering-with-opponent",
    });
    expect(offenceOf("offside-position", "rebound")).toEqual({
      offence: true,
      reason: "gaining-advantage",
    });
  });

  it("keeps a deliberate save as gaining an advantage", () => {
    expect(offenceOf("offside-position", "deliberate-save")).toEqual({
      offence: true,
      reason: "gaining-advantage",
    });
  });

  it("treats a deliberate play, successful or not, as a reset", () => {
    expect(offenceOf("offside-position", "deliberate-play")).toEqual({
      offence: false,
      reason: "deliberate-play-resets",
    });
    expect(offenceOf("offside-position", "unsuccessful-deliberate-play")).toEqual({
      offence: false,
      reason: "deliberate-play-resets",
    });
  });

  it("gives no offence straight from a goal kick, throw-in or corner", () => {
    expect(offenceOf("offside-position", "restart")).toEqual({ offence: false, reason: "restart" });
    expect(offenceOf("restart-no-offence", "plays-ball")).toEqual({
      offence: false,
      reason: "restart",
    });
  });

  it("gives no offence when the position case is onside", () => {
    for (const positionCase of ["in-own-half", "not-ahead-of-ball", "level", "short"] as const) {
      expect(offenceOf(positionCase, "plays-ball")).toEqual({ offence: false, reason: "onside" });
    }
  });
});

describe("judgeVerdict and offence choices", () => {
  it("maps position and involvement to the three judge answers", () => {
    expect(judgeVerdict("level", "plays-ball")).toBe("onside");
    expect(judgeVerdict("offside-position", "stays-out")).toBe("offside-position-only");
    expect(judgeVerdict("offside-position", "deliberate-play")).toBe("offside-position-only");
    expect(judgeVerdict("offside-position", "restart")).toBe("offside-position-only");
    expect(judgeVerdict("restart-no-offence", "plays-ball")).toBe("offside-position-only");
    expect(judgeVerdict("offside-position", "plays-ball")).toBe("offside-offence");
  });

  it("maps the six UI choices in UI-SPEC order", () => {
    expect(OFFENCE_CHOICES.map((choice) => choice.label)).toEqual([
      "Stays out of it",
      "Plays the ball",
      "Blocks the goalkeeper’s view",
      "Plays a rebound off the post",
      "Receives a defender’s deliberate pass",
      "Receives it straight from a throw-in",
    ]);
    expect(OFFENCE_CHOICES.map((choice) => choice.involvement)).toEqual([
      "stays-out",
      "plays-ball",
      "blocks-view",
      "rebound",
      "deliberate-play",
      "restart",
    ]);
  });

  it("quotes the sanction", () => {
    expect(SANCTION).toBe(
      "If an offside offence occurs, the referee awards an indirect free kick where the offence occurred, including if it is in the player's own half of the field of play.",
    );
  });
});
