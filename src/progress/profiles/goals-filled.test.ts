// @vitest-environment node
// The walker profile `goals-filled` (07-14, D-28): every field of the goals page filled with synthetic
// text (a target role, a second role, a why, a complete study plan) and a PFSA answer with two courses,
// so the page, the Role Map and the map's PFSA line can be checked prefilled. No real person's words.
// Built with the same functions the app uses, written through the real export, with a fixed date.
// `UPDATE_PROFILES=1 npx vitest run src/progress/profiles/goals-filled.test.ts` writes the file.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emptyPlacement } from "../../placement/state.ts";
import { readPlacement } from "../../placement/store.ts";
import { applyImport, parseImport } from "../export.ts";
import { readGoals } from "../goals.ts";
import { goalsValueSchema, placementValueSchema } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const GOALS = {
  version: 1,
  primaryRole: "head-of-recruitment",
  secondRole: "sporting-director",
  why: "I want to help a club choose players well and treat people fairly while it does.",
  plan: { when: "Sunday morning", action: "do-reviews" },
} as const;

const PLACEMENT = {
  ...emptyPlacement(),
  pfsa: {
    asked: true as const,
    courses: ["level-2-opposition-analysis", "level-2-data-analysis"],
  },
};

describe("goals-filled profile", () => {
  it("holds a goals row with every field set and a PFSA answer with two courses", async () => {
    const profile = await buildProfile({
      settings: [
        { key: "goals", value: GOALS },
        { key: "placement", value: PLACEMENT },
      ],
    });
    writeOrCheckProfile("goals-filled", profile);
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    const settings = table("settings")?.rows as { key: string; value: unknown }[];
    expect(settings.map((row) => row.key).sort()).toEqual(["goals", "placement"]);
    const goals = goalsValueSchema.parse(settings.find((row) => row.key === "goals")?.value);
    expect(goals).toEqual(GOALS);
    expect(goals.why?.length).toBeLessThanOrEqual(280);
    const placement = placementValueSchema.parse(
      settings.find((row) => row.key === "placement")?.value,
    );
    expect(placement.pfsa?.courses).toHaveLength(2);
    expect(Object.keys(placement.parts)).toHaveLength(0);
    expect(table("attempts")?.rows).toHaveLength(0);
    expect(table("cards")?.rows).toHaveLength(0);
  });

  it("holds no date, deadline or number to reach", () => {
    expect(Object.keys(GOALS).sort()).toEqual([
      "plan",
      "primaryRole",
      "secondRole",
      "version",
      "why",
    ]);
    expect(Object.keys(GOALS.plan).sort()).toEqual(["action", "when"]);
  });

  it("imports through the real import path and reads back every field", async () => {
    const text = readFileSync("tests/walker/profiles/goals-filled.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await readGoals(store)).toEqual(GOALS);
    expect((await readPlacement(store)).pfsa?.courses).toEqual([
      "level-2-opposition-analysis",
      "level-2-data-analysis",
    ]);
  });
});
