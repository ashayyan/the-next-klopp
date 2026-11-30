// @vitest-environment node
// 08-22, D-21: the wrap-up notes. One row per (chapter, part), upserted, never throwing, cut to the
// part's limit, and valid in the progress export.
import "../../progress/filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { exportProgress } from "../../progress/export.ts";
import { progressExportSchema } from "../../progress/schema.ts";
import { testStore } from "../../progress/testing.ts";
import { readWrapNotes, saveWrapNote, WRAP_MAX, wrapLessonId } from "./wrapNotes.ts";

describe("readWrapNotes", () => {
  it("is empty for a chapter with no notes", async () => {
    expect(await readWrapNotes("the-pitch", await testStore())).toEqual({ explain: "", scout: "" });
  });

  it("reads back each part, and never another chapter's notes", async () => {
    const store = await testStore();
    await saveWrapNote("the-pitch", "explain", "Two sentences.", store);
    await saveWrapNote("the-pitch", "scout", "Lines and thirds.", store);
    await saveWrapNote("laws", "explain", "Not this chapter.", store);
    expect(await readWrapNotes("the-pitch", store)).toEqual({
      explain: "Two sentences.",
      scout: "Lines and thirds.",
    });
  });

  it("is empty and never throws when the store cannot be read", async () => {
    const store = await testStore();
    store.notes.toArray = () => Promise.reject(new Error("closed"));
    expect(await readWrapNotes("the-pitch", store)).toEqual({ explain: "", scout: "" });
  });
});

describe("saveWrapNote", () => {
  it("writes lessonId wrap:<chapterId> and the part as stepId", async () => {
    const store = await testStore();
    expect(await saveWrapNote("the-pitch", "explain", "Hello.", store)).toBe(true);
    const rows = await store.notes.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      lessonId: "wrap:the-pitch",
      stepId: "explain",
      text: "Hello.",
    });
    expect(wrapLessonId("the-pitch")).toBe("wrap:the-pitch");
  });

  it("upserts by (lessonId, stepId): a second save replaces the text and keeps one row", async () => {
    const store = await testStore();
    await saveWrapNote("the-pitch", "explain", "First.", store);
    const [first] = await store.notes.toArray();
    await saveWrapNote("the-pitch", "explain", "Second.", store);
    const rows = await store.notes.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.text).toBe("Second.");
    expect(rows[0]?.id).toBe(first?.id);
    expect(rows[0]?.createdAt).toBe(first?.createdAt);
  });

  it("keeps the two parts apart", async () => {
    const store = await testStore();
    await saveWrapNote("the-pitch", "explain", "A.", store);
    await saveWrapNote("the-pitch", "scout", "B.", store);
    expect(await store.notes.count()).toBe(2);
  });

  it("cuts the text to the part's limit (400 and 300)", async () => {
    const store = await testStore();
    await saveWrapNote("the-pitch", "explain", "a".repeat(500), store);
    await saveWrapNote("the-pitch", "scout", "b".repeat(500), store);
    const notes = await readWrapNotes("the-pitch", store);
    expect(notes.explain).toHaveLength(WRAP_MAX.explain);
    expect(notes.scout).toHaveLength(WRAP_MAX.scout);
    expect(WRAP_MAX).toEqual({ explain: 400, scout: 300 });
  });

  it("writes nothing for empty text on a part never saved, and clears a saved part", async () => {
    const store = await testStore();
    expect(await saveWrapNote("the-pitch", "explain", "", store)).toBe(true);
    expect(await store.notes.count()).toBe(0);
    await saveWrapNote("the-pitch", "explain", "Words.", store);
    expect(await saveWrapNote("the-pitch", "explain", "", store)).toBe(true);
    expect((await readWrapNotes("the-pitch", store)).explain).toBe("");
  });

  it("returns false and never throws when the write is refused", async () => {
    const store = await testStore();
    store.notes.put = () => Promise.reject(new Error("quota"));
    expect(await saveWrapNote("the-pitch", "explain", "Words.", store)).toBe(false);
  });

  it("returns false when the chapter id makes a row the schema refuses", async () => {
    const store = await testStore();
    expect(await saveWrapNote("c".repeat(200), "explain", "Words.", store)).toBe(false);
  });

  it("writes a note row that the progress export accepts (wrap:<id> is a valid lessonId)", async () => {
    const store = await testStore();
    await saveWrapNote("the-pitch", "scout", "Thirds.", store);
    const file = await exportProgress({ store });
    expect(progressExportSchema.safeParse(file).success).toBe(true);
  });

  it("writes no card, review log or study day", async () => {
    const store = await testStore();
    await saveWrapNote("the-pitch", "explain", "Words.", store);
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
    expect(await store.studyDays.count()).toBe(0);
  });
});
