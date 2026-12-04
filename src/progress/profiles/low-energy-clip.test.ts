// @vitest-environment node
// The walker profile of the low-energy clip (08-31, WG-03, D-36). Seed it with
// `tnk-now=2026-12-10T06:00:00.000Z`.
//
// `low-energy-clip`: the shipped golden lesson, both Track 0 lessons and two fixture lessons are
// finished and no card was ever made, so no card is due or learned. The one lesson left in the
// fixtures build, fx-pitch-answers (effort low, 5 minutes), would be the Phase 6 short session; with
// the clip step of D-36 the picker offers a Watch Gym clip first, so the session is one clip.
//
// `UPDATE_PROFILES=1` writes tests/walker/profiles/low-energy-clip.json; a plain run checks the
// committed file still equals what the app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nextClip } from "../../watch-gym/select.ts";
import { dueToday } from "../dueCards.ts";
import { applyImport, parseImport } from "../export.ts";
import { type LessonProgressRow, progressExportSchema } from "../schema.ts";
import { sessionContent } from "../session.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";
import { BUILD_MISSIONS } from "./watchGym.ts";

const DAY = "2026-12-10";

interface LessonSpec {
  version: number;
  effort: "low" | "normal";
  durationMin: number;
  steps: { id: string; stage: LessonProgressRow["stage"] }[];
}

/** The shipped lessons (golden 07-13, Track 0 07-20); every other id here is a fixture. */
const GOLDEN = "pitch-dimensions";
const TOUR = "how-the-app-works";
const LOOP = "the-lesson-loop";
const SHIPPED_SPECS: Record<string, string> = {
  [GOLDEN]: "content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json",
  [TOUR]: "content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json",
  [LOOP]: "content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json",
};
const FINISHED = ["fx-a-goal-in-ten-actions", "fx-pitch-tools", GOLDEN, TOUR, LOOP] as const;

const lessonOf = (id: string): LessonSpec =>
  JSON.parse(
    readFileSync(SHIPPED_SPECS[id] ?? `content/_fixtures/${id}/lesson.json`, "utf8"),
  ) as LessonSpec;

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

describe("walker profile low-energy-clip", () => {
  it("holds five finished lessons and no card", async () => {
    const profile = await buildProfile({
      lessonProgress: finished(FINISHED),
      studyDays: [{ day: "2026-12-01", units: 3, minutes: 6, lowEnergy: false }],
    });
    writeOrCheckProfile("low-energy-clip", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
  });

  it("offers a clip, not the low-effort lesson, when no card is due", async () => {
    const text = readFileSync("tests/walker/profiles/low-energy-clip.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) throw new Error("profile does not parse");
    const store = await testStore();
    await applyImport(parsed.data, store);
    const cards = await store.cards.toArray();
    expect(cards).toEqual([]);
    expect(dueToday(cards, DAY)).toEqual([]);
    const finishedIds = (await store.lessonProgress.toArray()).map((row) => row.lessonId).sort();
    expect(finishedIds).toEqual([...FINISHED].sort());
    expect(await store.attempts.toArray()).toEqual([]);

    const lesson = lessonOf("fx-pitch-answers");
    expect(lesson.effort).toBe("low");
    expect(lesson.durationMin).toBeLessThanOrEqual(5);
    const clip = nextClip(BUILD_MISSIONS, new Map());
    expect(clip).toBe("wg1-city-liverpool-shot-spot");
    expect(
      sessionContent({
        due: [],
        nextClip: clip,
        nextLesson: {
          id: "fx-pitch-answers",
          effort: lesson.effort,
          durationMin: lesson.durationMin,
        },
        learned: [],
      }),
    ).toEqual({ kind: "clip", missionId: "wg1-city-liverpool-shot-spot" });
  });
});
