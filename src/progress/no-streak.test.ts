// @vitest-environment node
// D-03, PROG-03: progress stores days, never runs of days. No table key, index path or schema property
// may name a streak, a run of consecutive days, missed days or an overdue or backlog count. Keys only,
// never values: a note may contain any word. The collector is shared with the export schema check.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { TABLE_SCHEMA } from "./db.ts";
import { findStreakKeys, jsonSchemaKeys, type KeyHit, tableSchemaKeys } from "./no-streak.ts";
import { ROW_SCHEMAS } from "./schema.ts";

/** The UI-SPEC terminal line for one hit. */
const line = (hit: KeyHit) =>
  `no-streak: key “${hit.key}” in ${hit.where} matches streak, consecutive, missed, overdue or backlog. Progress stores days, never runs of days; rename or remove it.`;

describe("no-streak", () => {
  it("finds no streak-like key in any Dexie table definition", () => {
    const hits = findStreakKeys(tableSchemaKeys(TABLE_SCHEMA));
    expect(hits.map(line).join("\n")).toBe("");
    // The collector saw the real keys (not an empty list).
    const keys = tableSchemaKeys(TABLE_SCHEMA).map((k) => k.key);
    expect(keys).toEqual(expect.arrayContaining(["key", "lessonId", "cardId", "dueDay", "skills"]));
  });

  it("finds no streak-like property in any progress Zod row type", () => {
    const hits = Object.entries(ROW_SCHEMAS).flatMap(([table, schema]) =>
      findStreakKeys(jsonSchemaKeys(z.toJSONSchema(schema), `Zod type ${table}`)),
    );
    expect(hits.map(line).join("\n")).toBe("");
    const seen = Object.entries(ROW_SCHEMAS).flatMap(([table, schema]) =>
      jsonSchemaKeys(z.toJSONSchema(schema), table).map((k) => k.key),
    );
    expect(seen).toEqual(expect.arrayContaining(["lessonId", "doneStepIds", "fsrs", "payload"]));
  });

  it("finds no streak-like property in the export file schema (06-03)", () => {
    const file = JSON.parse(readFileSync("schemas/progress-export.schema.json", "utf8"));
    const keys = jsonSchemaKeys(file, "export schema");
    expect(findStreakKeys(keys).map(line).join("\n")).toBe("");
    // The collector reached the row properties inside $defs, not only the top level.
    expect(keys.map((k) => k.key)).toEqual(
      expect.arrayContaining(["meta", "exportSchemaVersion", "lessonId", "doneStepIds", "payload"]),
    );
  });

  describe("self-test: the collector reports a planted key", () => {
    it("in a JSON schema, however deep", () => {
      const planted = z.strictObject({
        day: z.string(),
        nested: z.strictObject({ missedDays: z.number() }),
      });
      const hits = findStreakKeys(jsonSchemaKeys(z.toJSONSchema(planted), "planted type"));
      expect(hits.map((h) => h.key)).toEqual(["missedDays"]);
      expect(line(hits[0] as KeyHit)).toContain("key “missedDays” in planted type");
    });

    it("in a Dexie store string, in the primary key and in an index", () => {
      const planted = {
        studyDays: "day, currentStreak",
        progress: "++consecutiveDays, *overdueIds",
      };
      const keys = findStreakKeys(tableSchemaKeys(planted)).map((h) => h.key);
      expect(keys.sort()).toEqual(["consecutiveDays", "currentStreak", "overdueIds"]);
    });

    it("matches each of the five words, in any case, and nothing else", () => {
      for (const word of ["streak", "Consecutive", "MISSED", "overdueCount", "backlogSize"]) {
        expect(findStreakKeys([{ key: word, where: "x" }])).toHaveLength(1);
      }
      expect(findStreakKeys([{ key: "dueDay", where: "x" }])).toEqual([]);
    });

    it("looks at keys only: a value that says streak is fine", () => {
      const row = z.strictObject({ text: z.string() });
      expect(findStreakKeys(jsonSchemaKeys(z.toJSONSchema(row), "note"))).toEqual([]);
    });
  });
});
