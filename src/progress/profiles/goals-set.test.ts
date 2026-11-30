// @vitest-environment node
// The walker profile `goals-set` (07-12, D-30): a goals row with a primary role and nothing else, so the
// Role Map can prove "Your target" before the goals page exists. Built from the same functions the app
// uses, written through the real export, with a synthetic fixed date.
// `UPDATE_PROFILES=1 npx vitest run src/progress/profiles/goals-set.test.ts` writes the file.
import "../filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { applyImport, parseImport } from "../export.ts";
import { readGoals } from "../goals.ts";
import { goalsValueSchema } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const GOALS = { version: 1, primaryRole: "head-of-recruitment" } as const;

describe("goals-set profile", () => {
  it("holds one goals row with a primary role and nothing else", async () => {
    const profile = await buildProfile({ settings: [{ key: "goals", value: GOALS }] });
    writeOrCheckProfile("goals-set", profile);
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    const settings = table("settings")?.rows as { key: string; value: unknown }[];
    expect(settings).toHaveLength(1);
    expect(settings[0]?.key).toBe("goals");
    expect(goalsValueSchema.parse(settings[0]?.value)).toEqual(GOALS);
    expect(table("attempts")?.rows).toHaveLength(0);
    expect(table("cards")?.rows).toHaveLength(0);
  });

  it("imports through the real import path and reads back as the target role", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("tests/walker/profiles/goals-set.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect((await readGoals(store)).primaryRole).toBe("head-of-recruitment");
  });
});
