// @vitest-environment node
// The walker profile `chapter1-done` (08-22): the lessons of the fixtures build's fixture chapter
// (content/_fixtures/chapters/t01-the-game.json: fx-pitch-tools and fx-pitch-answers) are finished and
// its wrap-up is not, so the part page shows the wrap-up row without "Best after the chapter’s
// lessons." and the wrap-up page is fresh. Seed with `tnk-now=2026-12-10T06:00:00.000Z`.
// `UPDATE_PROFILES=1` writes tests/walker/profiles/chapter1-done.json; a plain run checks the
// committed file still equals what the app would write. The profile holds no real learner data.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chaptersSchema } from "../../schemas/chapters.ts";
import { readChapterEnds } from "../chapterEnds.ts";
import { applyImport, parseImport } from "../export.ts";
import { type LessonProgressRow, progressExportSchema } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

interface FixtureLesson {
  id: string;
  version: number;
  steps: { id: string; stage: LessonProgressRow["stage"] }[];
}

const FIXTURE_CHAPTERS = "content/_fixtures/chapters/t01-the-game.json";

const lessonOf = (id: string): FixtureLesson =>
  JSON.parse(readFileSync(`content/_fixtures/${id}/lesson.json`, "utf8")) as FixtureLesson;

/** The fixture chapter's lesson ids, read from the file the fixtures build merges. */
function chapterLessons(): string[] {
  const file = chaptersSchema.parse(JSON.parse(readFileSync(FIXTURE_CHAPTERS, "utf8")));
  const chapter = file.chapters[0];
  if (!chapter) throw new Error("the fixture chapters file has no chapter");
  return chapter.lessons;
}

function finished(ids: readonly string[]): LessonProgressRow[] {
  return ids.map((id, i): LessonProgressRow => {
    const lesson = lessonOf(id);
    const last = lesson.steps[lesson.steps.length - 1];
    if (!last) throw new Error(`${id} has no steps`);
    const day = `2026-12-0${i + 1}`;
    return {
      lessonId: id,
      lessonVersion: lesson.version,
      stepId: last.id,
      stage: last.stage,
      doneStepIds: lesson.steps.map((s) => s.id),
      startedAt: `${day}T09:00:00.000Z`,
      updatedAt: `${day}T09:20:00.000Z`,
      finishedAt: `${day}T09:20:00.000Z`,
    };
  });
}

describe("walker profile chapter1-done", () => {
  it("holds the fixture chapter's lessons finished and writes the committed file", async () => {
    const profile = await buildProfile({
      lessonProgress: finished(chapterLessons()),
      studyDays: [{ day: "2026-12-02", units: 2, minutes: 8, lowEnergy: false }],
    });
    writeOrCheckProfile("chapter1-done", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
  });

  it("leaves the wrap-up undone: no chapterEnds, no note, no card", async () => {
    const text = readFileSync("tests/walker/profiles/chapter1-done.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) throw new Error("profile does not parse");
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await readChapterEnds(store)).toEqual({});
    expect(await store.notes.count()).toBe(0);
    expect(await store.cards.count()).toBe(0);
    const rows = await store.lessonProgress.toArray();
    expect(rows.map((row) => row.lessonId).sort()).toEqual([...chapterLessons()].sort());
    expect(rows.every((row) => row.finishedAt !== undefined)).toBe(true);
  });
});
