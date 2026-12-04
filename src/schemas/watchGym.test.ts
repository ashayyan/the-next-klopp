// WG-04 proof (D-24, D-25): four fixture missions for Levels 2-5 parse with the one Watch Gym schema
// of 08-07 (no schema change), and every question answered, graded or shown, maps through
// toAttemptRow to a row the existing attemptRowSchema accepts (no change to src/progress/schema.ts).
// The fixtures are flat files under content/_fixtures/watch-gym/; only Vitest reads them.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadMissions } from "../../scripts/lib/content/context.ts";
import { attemptRowSchema } from "../progress/schema.ts";
import { type AnswerOutcome, toAttemptRow } from "../watch-gym/attempt.ts";
import { type Mission, type MissionQuestion, missionSchema } from "./watchGym.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const DIR = join(ROOT, "content", "_fixtures", "watch-gym");
const meta = { at: "2026-11-30T09:00:00.000Z", ms: 3200 };

const load = (file: string): Mission =>
  missionSchema.parse(JSON.parse(readFileSync(join(DIR, file), "utf8")));

const CASES = [
  { file: "l2-sequence.json", level: 2, format: "sequence" },
  { file: "l3-condensed.json", level: 3, format: "condensed" },
  { file: "l4-half.json", level: 4, format: "half" },
  { file: "l5-full.json", level: 5, format: "full" },
] as const;

/** A correct, graded outcome of the kind the question takes. */
function gradedOutcome(q: MissionQuestion): AnswerOutcome {
  const a = q.answer;
  switch (a.kind) {
    case "tap-point":
      return { kind: "tap", tap: { x: a.x, y: a.y }, errorM: 0, correct: true };
    case "pick-zone":
      return { kind: "zone", cell: a.cells[0] as string, correct: true };
    case "pick-player":
      return { kind: "player", entity: a.entity, correct: true };
    case "choice":
      return { kind: "choice", optionId: a.answer, correct: true };
  }
}

describe.each(CASES)("Level $level fixture $file", ({ file, level, format }) => {
  const mission = load(file);

  it("parses with the one mission schema at its level and format", () => {
    expect(mission.level).toBe(level);
    expect(mission.format).toBe(format);
    expect(mission.fallback.scene).toBeTruthy();
  });

  it("stores every graded answer as an attempts row that attemptRowSchema accepts", () => {
    for (const q of mission.questions) {
      const row = toAttemptRow(mission, q, gradedOutcome(q), meta);
      expect(attemptRowSchema.parse(row)).toEqual(row);
      expect(row).toMatchObject({ kind: "watch-gym", itemId: q.id, correct: true });
      expect(row.payload.clipId).toBe(mission.id);
    }
  });

  it("stores Show the answer as an ungraded attempts row", () => {
    for (const q of mission.questions) {
      const row = toAttemptRow(mission, q, { kind: "shown" }, meta);
      expect(attemptRowSchema.parse(row)).toEqual(row);
      expect(row.correct).toBe(false);
      expect(row.choiceId).toBeUndefined();
    }
  });
});

describe("level shapes", () => {
  it("Level 2 is a sequence with one player to watch", () => {
    const m = load("l2-sequence.json");
    expect(m.mission.some((line) => /only Walker/i.test(line))).toBe(true);
  });

  it("Level 3 has a 3-item watch card and two pause-and-predict questions", () => {
    const m = load("l3-condensed.json");
    expect(m.mission).toHaveLength(3);
    expect(m.questions).toHaveLength(2);
    for (const q of m.questions) expect(typeof q.askAt).toBe("number");
  });

  it("Level 4 has three blocks of 15 minutes", () => {
    const m = load("l4-half.json");
    expect(m.blocks).toHaveLength(3);
    for (const b of m.blocks ?? []) expect(b.end - b.start).toBe(900);
  });

  it("Level 5 has a note template", () => {
    const m = load("l5-full.json");
    expect(m.noteTemplate?.length ?? 0).toBeGreaterThan(0);
  });

  it("the four fixtures between them use every answer kind", () => {
    const kinds = new Set(CASES.flatMap((c) => load(c.file).questions.map((q) => q.answer.kind)));
    expect([...kinds].sort()).toEqual(["choice", "pick-player", "pick-zone", "tap-point"]);
  });
});

describe("fixtures stay test-only (T-08-75)", () => {
  it("the mission loader reads none of the flat Level 2-5 files", () => {
    const ids = loadMissions(ROOT).map((m) => m.data?.id);
    for (const c of CASES) expect(ids).not.toContain(load(c.file).id);
  });
});
