// The panel answers (08-11, D-32, D-33): grading of every Level 1 kind, the Text version's zone names,
// the attempt outcome (a shown answer carries neither a tap nor a choiceId, T-08-26) and the reveal
// lines, on the fixture missions.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { attemptRowSchema } from "../progress/schema.ts";
import { type Mission, type MissionQuestion, missionSchema } from "../schemas/watchGym.ts";
import {
  cellId,
  gradePick,
  outcomeOf,
  parseCellId,
  REVEAL_CORRECT,
  REVEAL_MISS,
  REVEAL_SHOWN,
  revealCopy,
  type ZoneAnswer,
  zoneOptions,
} from "./answers.ts";
import { toAttemptRow } from "./attempt.ts";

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
const first = (m: Mission): MissionQuestion => m.questions[0] as MissionQuestion;
const zone = fixture("fx-wg-zone");
const tap = fixture("fx-wg-tap");
const player = fixture("fx-wg-player");
const meta = { at: "2026-11-30T09:00:00.000Z", ms: 1200 };

describe("cell ids", () => {
  it("round-trip c<col>-r<row>", () => {
    expect(cellId({ col: 4, row: 1 })).toBe("c4-r1");
    expect(parseCellId("c4-r1")).toEqual({ col: 4, row: 1 });
    expect(parseCellId("c6-r1")).toBeNull();
  });
});

describe("zoneOptions", () => {
  it("lists the four rows for a whole-row answer", () => {
    const options = zoneOptions(first(zone).answer as ZoneAnswer);
    expect(options.map((o) => o.label)).toEqual([
      "Left wing",
      "Left of centre",
      "Right of centre",
      "Right wing",
    ]);
    expect(options[2]?.cells).toHaveLength(6);
  });

  it("lists the six columns for a whole-column answer", () => {
    const options = zoneOptions({
      kind: "pick-zone",
      cells: ["c4-r0", "c4-r1", "c4-r2", "c4-r3"],
      zoneName: "final third",
    });
    expect(options).toHaveLength(6);
    expect(options[4]?.label).toBe("Final third");
  });

  it("lists every cell by name otherwise", () => {
    const options = zoneOptions({ kind: "pick-zone", cells: ["c5-r1"], zoneName: "box" });
    expect(options).toHaveLength(24);
    expect(options.find((o) => o.id === "c5-r1")?.label).toBe(
      "Opposition box area, left of centre",
    );
  });
});

describe("gradePick", () => {
  it("pick-zone: a cell of the answer row is correct, another row is not", () => {
    const q = first(zone);
    expect(gradePick(q, { kind: "zone", cells: [{ col: 0, row: 2 }] })).toMatchObject({
      correct: true,
    });
    expect(gradePick(q, { kind: "zone", cells: [{ col: 0, row: 1 }] })).toMatchObject({
      correct: false,
    });
    const row = zoneOptions(q.answer as ZoneAnswer)[2];
    expect(gradePick(q, { kind: "zone", cells: row?.cells ?? [] })).toMatchObject({
      correct: true,
    });
  });

  it("pick-player: correct only for the answer entity", () => {
    const q = first(player);
    expect(gradePick(q, { kind: "player", entity: "mendy" })).toMatchObject({ correct: true });
    expect(gradePick(q, { kind: "player", entity: "sane" })).toMatchObject({ correct: false });
  });

  it("tap-point: a tap within the tolerance and the cell holding the spot are correct", () => {
    const q = first(tap);
    const near = gradePick(q, { kind: "tap", tap: { x: 98.5, y: 26 } });
    expect(near.kind === "tap" && near.result.correct).toBe(true);
    const cell = gradePick(q, { kind: "cell", cell: { col: 5, row: 1 } });
    expect(cell.kind === "tap" && cell.result.correct).toBe(true);
  });

  it("throws on a pick of the wrong kind", () => {
    expect(() => gradePick(first(zone), { kind: "player", entity: "mendy" })).toThrow(RangeError);
  });
});

describe("outcomeOf and the attempt row", () => {
  it("a zone answer stores the cell id as choiceId", () => {
    const answer = gradePick(first(zone), { kind: "zone", cells: [{ col: 1, row: 2 }] });
    const row = toAttemptRow(zone, first(zone), outcomeOf(answer), meta);
    expect(row.choiceId).toBe("c1-r2");
    expect(row.correct).toBe(true);
    expect(attemptRowSchema.safeParse(row).success).toBe(true);
  });

  it("a player answer stores the entity id as choiceId", () => {
    const answer = gradePick(first(player), { kind: "player", entity: "sane" });
    const row = toAttemptRow(player, first(player), outcomeOf(answer), meta);
    expect(row.choiceId).toBe("sane");
    expect(row.correct).toBe(false);
  });

  it("a shown answer carries neither a tap nor a choiceId, and is not correct", () => {
    for (const m of [zone, tap, player]) {
      const row = toAttemptRow(m, first(m), outcomeOf({ kind: "shown" }), meta);
      expect(row.correct).toBe(false);
      expect(row.choiceId).toBeUndefined();
      expect(row.payload.tap).toBeUndefined();
      expect(row.payload.errorM).toBeUndefined();
      expect(attemptRowSchema.safeParse(row).success).toBe(true);
    }
  });
});

describe("revealCopy", () => {
  it("names the zone on a correct and a missed zone answer", () => {
    const q = first(zone);
    const right = revealCopy(q, gradePick(q, { kind: "zone", cells: [{ col: 1, row: 2 }] }));
    expect(right).toMatchObject({
      verdict: "correct",
      verdictText: REVEAL_CORRECT,
      detail: "The answer is the right of centre.",
    });
    const wrong = revealCopy(q, gradePick(q, { kind: "zone", cells: [{ col: 1, row: 0 }] }));
    expect(wrong).toMatchObject({ verdict: "miss", verdictText: REVEAL_MISS });
  });

  it("names the player, and leaves line 2 out without a label", () => {
    const q = first(player);
    const answer = gradePick(q, { kind: "player", entity: "sane" });
    expect(revealCopy(q, answer, "Benjamin Mendy").detail).toBe("The answer is Benjamin Mendy.");
    expect(revealCopy(q, answer).detail).toBeNull();
  });

  it("says the gap for a missed tap and nothing for a correct one", () => {
    const q = first(tap);
    const miss = revealCopy(q, gradePick(q, { kind: "tap", tap: { x: 60, y: 34 } }));
    expect(miss.gap).toBe(true);
    expect(miss.detail).toMatch(/^About \d+ m from the spot\.$/);
    expect(revealCopy(q, gradePick(q, { kind: "tap", tap: { x: 99, y: 25 } })).detail).toBeNull();
  });

  it("after Show the answer: 'Here is the answer.' and the named answer, never a gap", () => {
    expect(revealCopy(first(tap), { kind: "shown" })).toMatchObject({
      verdict: "shown",
      verdictText: REVEAL_SHOWN,
      detail: null,
    });
    expect(revealCopy(first(zone), { kind: "shown" }).detail).toBe(
      "The answer is the right of centre.",
    );
  });
});
