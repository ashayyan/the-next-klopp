// @vitest-environment node
// The walker's synthetic profiles (D-07). `UPDATE_PROFILES=1 npx vitest run src/progress/profiles`
// writes tests/walker/profiles/*.json through the real exportProgress; a plain run checks that the
// committed files still equal what the app would write, by parsed-JSON equality.
import "../filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { applyImport, parseImport } from "../export.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const AT = "2026-11-28T09:00:00.000Z";

async function midLesson() {
  return buildProfile({
    lessonProgress: [
      {
        lessonId: "fx-pitch-tools",
        lessonVersion: 1,
        stepId: "predict-the-area",
        stage: "predict",
        doneStepIds: ["hook-the-grid", "see-the-pitch", "touch-the-striker"],
        startedAt: AT,
        updatedAt: AT,
      },
    ],
    studyDays: [{ day: "2026-11-28", units: 3, minutes: 5, lowEnergy: false }],
  });
}

describe("walker profiles", () => {
  it("fresh is the export of an empty store", async () => {
    const profile = await buildProfile();
    writeOrCheckProfile("fresh", profile);
    expect(profile.data.data.every((entry) => entry.rows.length === 0)).toBe(true);
    expect(profile.data.data.map((entry) => entry.tableName)).toHaveLength(8);
  });

  it("mid-lesson holds fx-pitch-tools at predict-the-area", async () => {
    const profile = await midLesson();
    writeOrCheckProfile("mid-lesson", profile);
    const lessons = profile.data.data.find((entry) => entry.tableName === "lessonProgress");
    expect(lessons?.rows).toHaveLength(1);
    expect(lessons?.rows[0]).toMatchObject({
      lessonId: "fx-pitch-tools",
      stepId: "predict-the-area",
      stage: "predict",
    });
  });

  it("every committed profile imports through the real import path", async () => {
    for (const name of ["fresh", "mid-lesson"]) {
      const { readFileSync } = await import("node:fs");
      const text = readFileSync(`tests/walker/profiles/${name}.json`, "utf8");
      const parsed = await parseImport({ size: text.length, text: async () => text });
      expect(parsed.ok, `${name} parses`).toBe(true);
      if (!parsed.ok) continue;
      const store = await testStore();
      await applyImport(parsed.data, store);
      expect(await store.lessonProgress.count()).toBe(name === "fresh" ? 0 : 1);
    }
  });
});
