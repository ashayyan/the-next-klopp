// The typed accessors over `virtual:tnk-lessons`. Vitest runs in test mode, so the module holds
// every lesson and fixture (scripts/lib/content/select.ts).
import { describe, expect, it } from "vitest";
import { chapterLessons } from "./browse.ts";
import { lessonMetaNow, loadLessonMeta } from "./lessonMeta.ts";
import {
  buildDate,
  curriculum,
  findLesson,
  lessons,
  order,
  stepHeading,
  trackById,
  whatsNew,
} from "./lessons.ts";

describe("content accessors", () => {
  it("names all 29 tracks and finds one by id", () => {
    expect(curriculum.tracks).toHaveLength(29);
    expect(trackById("t01-the-game")?.parts[0]?.chapter).toBe("part-a");
    expect(trackById("t99-none")).toBeUndefined();
  });

  it("keeps the fixture lesson out of its chapter but in the study order", () => {
    expect(chapterLessons(lessons, order, "t01-the-game", "part-a").map((l) => l.id)).not.toContain(
      "fx-a-goal-in-ten-actions",
    );
    expect(order).toContain("fx-a-goal-in-ten-actions");
    expect(findLesson("fx-a-goal-in-ten-actions")?.fixture).toBe(true);
  });

  it("gives What's new and the build date", () => {
    expect(whatsNew.entries.some((e) => e.title === "The app is ready for lessons")).toBe(true);
    expect(buildDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("loads a lesson's meta as its own module: headings, sources and terms (08-01)", async () => {
    expect(stepHeading("fx-pitch-tools", "hook-the-grid")).toBeUndefined();
    const meta = await loadLessonMeta("fx-pitch-tools");
    expect(meta?.stepHeadings["hook-the-grid"]).toBe("The pitch is a grid");
    expect(meta?.glossary["penalty-area"]?.term).toBe("Penalty area");
    expect(meta?.sources["src-ifab-laws-2026-27"]?.publisher).toBe("The IFAB");
    expect(lessonMetaNow("fx-pitch-tools")).toBe(meta);
    expect(stepHeading("fx-pitch-tools", "hook-the-grid")).toBe("The pitch is a grid");
  });

  it("resolves null for a lesson id the build does not have, never an inherited name", async () => {
    expect(await loadLessonMeta("no-such-lesson")).toBeNull();
    expect(await loadLessonMeta("constructor")).toBeNull();
  });
});
