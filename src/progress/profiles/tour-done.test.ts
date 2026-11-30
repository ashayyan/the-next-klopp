// @vitest-environment node
// The walker profile `tour-done` (07-20, D-37): the app tour (`how-the-app-works`) finished and
// nothing else, so no placement part was opened. Home then offers "Find your starting point" once.
// Built through the real export from the tour's own step list, with synthetic fixed dates.
// `UPDATE_PROFILES=1 npx vitest run src/progress/profiles/tour-done.test.ts` writes the file.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyImport, parseImport } from "../export.ts";
import { type LessonProgressRow, progressExportSchema } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const TOUR_SPEC = "content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json";
const STARTED = "2026-11-28T09:00:00.000Z";
const FINISHED = "2026-11-28T09:05:00.000Z";

interface TourSpec {
  id: string;
  version: number;
  steps: { id: string; stage: LessonProgressRow["stage"] }[];
}

function tourRow(): LessonProgressRow {
  const lesson = JSON.parse(readFileSync(TOUR_SPEC, "utf8")) as TourSpec;
  const last = lesson.steps[lesson.steps.length - 1];
  if (!last) throw new Error(`${lesson.id} has no steps`);
  return {
    lessonId: lesson.id,
    lessonVersion: lesson.version,
    stepId: last.id,
    stage: last.stage,
    doneStepIds: lesson.steps.map((s) => s.id),
    startedAt: STARTED,
    updatedAt: FINISHED,
    finishedAt: FINISHED,
  };
}

async function tourDone() {
  return buildProfile({ lessonProgress: [tourRow()] });
}

describe("tour-done profile", () => {
  it("holds the finished tour and nothing else", async () => {
    const profile = await tourDone();
    writeOrCheckProfile("tour-done", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    expect(table("lessonProgress")?.rows).toHaveLength(1);
    expect(table("lessonProgress")?.rows[0]).toMatchObject({
      lessonId: "how-the-app-works",
      finishedAt: FINISHED,
    });
    for (const name of ["settings", "cards", "reviewLogs", "attempts", "studyDays", "notes"]) {
      expect(table(name)?.rows, `${name} is empty`).toHaveLength(0);
    }
  });

  it("imports through the real import path with placement untouched", async () => {
    const text = readFileSync("tests/walker/profiles/tour-done.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await store.lessonProgress.count()).toBe(1);
    expect(await store.settings.get("placement")).toBeUndefined();
    expect(await store.attempts.count()).toBe(0);
  });
});
