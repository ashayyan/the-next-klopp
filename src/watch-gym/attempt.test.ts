// The attempt mapping of every Watch Gym answer kind (WG-04, D-25, D-33): each row must parse with
// the existing attemptRowSchema, so no change to src/progress/schema.ts is needed. The Level 1
// fixture missions give the real questions; a choice question (Levels 2-5) is inline.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { attemptRowSchema } from "../progress/schema.ts";
import { type Mission, type MissionQuestion, missionSchema } from "../schemas/watchGym.ts";
import { type AnswerOutcome, ownClipAttemptRow, toAttemptRow } from "./attempt.ts";
import { OWN_CLIP_ID } from "./ids.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const fixture = (name: string): Mission =>
  missionSchema.parse(
    JSON.parse(
      readFileSync(
        join(ROOT, "content", "_fixtures", "watch-gym", "level-1", name, "mission.json"),
        "utf8",
      ),
    ),
  );

const meta = { at: "2026-11-30T09:00:00.000Z", ms: 4321.6 };
const zone = fixture("fx-wg-zone");
const tap = fixture("fx-wg-tap");
const player = fixture("fx-wg-player");
const first = (m: Mission): MissionQuestion => m.questions[0] as MissionQuestion;

const choiceQuestion: MissionQuestion = {
  id: "first-mover",
  prompt: "Which line moves first?",
  askAt: 4.5,
  answer: {
    kind: "choice",
    options: [
      { id: "back", label: "The back line" },
      { id: "mid", label: "The midfield" },
    ],
    answer: "mid",
  },
  revealText: "The midfield moves first.",
  sources: ["src-wyscout-public-dataset"],
};

describe("toAttemptRow", () => {
  it("maps a tap-point answer with its tap and its error", () => {
    const row = toAttemptRow(
      tap,
      first(tap),
      { kind: "tap", tap: { x: 98.2, y: 25.1 }, errorM: 1.4, correct: true },
      meta,
    );
    expect(attemptRowSchema.parse(row)).toEqual(row);
    expect(row).toMatchObject({
      kind: "watch-gym",
      itemId: "shot-spot",
      correct: true,
      ms: 4322,
      at: meta.at,
      skills: ["one-question-clips"],
      payload: { clipId: "fx-wg-tap", tap: { x: 98.2, y: 25.1 }, errorM: 1.4 },
    });
    expect(row.choiceId).toBeUndefined();
  });

  it("maps a pick-zone answer to its cell id", () => {
    const row = toAttemptRow(
      zone,
      first(zone),
      { kind: "zone", cell: "c2-r2", correct: true },
      meta,
    );
    expect(attemptRowSchema.parse(row)).toEqual(row);
    expect(row).toMatchObject({
      itemId: "walker-lane",
      choiceId: "c2-r2",
      correct: true,
      payload: { clipId: "fx-wg-zone" },
    });
    expect(row.payload.tap).toBeUndefined();
    expect(row.payload.errorM).toBeUndefined();
  });

  it("maps a pick-player answer to its entity id", () => {
    const row = toAttemptRow(
      player,
      first(player),
      { kind: "player", entity: "walker", correct: false },
      meta,
    );
    expect(attemptRowSchema.parse(row)).toEqual(row);
    expect(row).toMatchObject({ itemId: "last-pass", choiceId: "walker", correct: false });
  });

  it("maps a choice answer to its option id", () => {
    const row = toAttemptRow(
      player,
      choiceQuestion,
      { kind: "choice", optionId: "mid", correct: true },
      meta,
    );
    expect(attemptRowSchema.parse(row)).toEqual(row);
    expect(row).toMatchObject({ itemId: "first-mover", choiceId: "mid", correct: true });
  });

  it("maps Show the answer to correct false with neither a tap nor a choice id, for every kind", () => {
    const cases: [Mission, MissionQuestion][] = [
      [tap, first(tap)],
      [zone, first(zone)],
      [player, first(player)],
      [player, choiceQuestion],
    ];
    for (const [mission, question] of cases) {
      const row = toAttemptRow(mission, question, { kind: "shown" }, meta);
      expect(attemptRowSchema.parse(row)).toEqual(row);
      expect(row.correct).toBe(false);
      expect(row.choiceId).toBeUndefined();
      expect(row.payload).toEqual({ clipId: mission.id });
      expect(row.itemId).toBe(question.id);
    }
  });

  it("refuses an outcome of another kind than the question takes", () => {
    const wrong: AnswerOutcome = { kind: "tap", tap: { x: 1, y: 1 }, errorM: 0, correct: true };
    expect(() => toAttemptRow(zone, first(zone), wrong, meta)).toThrow(RangeError);
  });

  it("never writes a negative time", () => {
    const row = toAttemptRow(zone, first(zone), { kind: "shown" }, { at: meta.at, ms: -5 });
    expect(row.ms).toBe(0);
    expect(attemptRowSchema.parse(row)).toEqual(row);
  });

  it("maps the reserved own-clip id with correct false and no errorM", () => {
    const own = { ...tap, id: OWN_CLIP_ID };
    const row = toAttemptRow(
      own,
      first(tap),
      { kind: "tap", tap: { x: 98, y: 25 }, errorM: 0.5, correct: true },
      meta,
    );
    expect(attemptRowSchema.parse(row)).toEqual(row);
    expect(row.correct).toBe(false);
    expect(row.payload).toEqual({ clipId: OWN_CLIP_ID });
  });
});

describe("ownClipAttemptRow", () => {
  it("is an ungraded watch-gym row that parses", () => {
    const row = ownClipAttemptRow(meta);
    expect(attemptRowSchema.parse(row)).toEqual(row);
    expect(row).toMatchObject({
      kind: "watch-gym",
      correct: false,
      payload: { clipId: "own-clip" },
    });
    expect(row.payload.errorM).toBeUndefined();
  });
});
