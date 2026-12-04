// @vitest-environment node
// 08-05, D-23: the chapterEnds settings row. Reads and writes never throw, a refused write is false,
// a finished wrap-up is stored once per chapter and no card is written.
import { describe, expect, it } from "vitest";
import { finishChapterEnd, markChapterEnd, readChapterEnds } from "./chapterEnds.ts";
import { testStore } from "./testing.ts";

const AT = "2026-12-01T10:00:00.000Z";
const LATER = "2026-12-02T10:00:00.000Z";

describe("readChapterEnds", () => {
  it("is an empty map when nothing is stored", async () => {
    expect(await readChapterEnds(await testStore())).toEqual({});
  });

  it("reads the stored map back", async () => {
    const store = await testStore();
    await store.settings.put({
      key: "chapterEnds",
      value: { version: 1, done: { "laws-of-the-game": AT } },
    });
    expect(await readChapterEnds(store)).toEqual({ "laws-of-the-game": AT });
  });

  it("is an empty map for a damaged row", async () => {
    const store = await testStore();
    await store.settings.put({
      key: "chapterEnds",
      value: { version: 2, done: { "Not Kebab": "yesterday" } },
    } as never);
    expect(await readChapterEnds(store)).toEqual({});
  });

  it("is an empty map and never throws when the store cannot be read", async () => {
    const store = await testStore();
    store.settings.get = () => Promise.reject(new Error("closed"));
    expect(await readChapterEnds(store)).toEqual({});
  });
});

describe("markChapterEnd", () => {
  it("stores one chapter and reads it back", async () => {
    const store = await testStore();
    expect(await markChapterEnd("laws-of-the-game", AT, store)).toBe(true);
    expect(await readChapterEnds(store)).toEqual({ "laws-of-the-game": AT });
    expect((await store.settings.get("chapterEnds"))?.value).toEqual({
      version: 1,
      done: { "laws-of-the-game": AT },
    });
  });

  it("keeps the other chapters, and one entry per chapter with its first instant", async () => {
    const store = await testStore();
    await markChapterEnd("laws-of-the-game", AT, store);
    await markChapterEnd("the-pitch", AT, store);
    expect(await markChapterEnd("laws-of-the-game", LATER, store)).toBe(true);
    const done = await readChapterEnds(store);
    expect(Object.keys(done).sort()).toEqual(["laws-of-the-game", "the-pitch"]);
    expect(done["laws-of-the-game"]).toBe(AT);
  });

  it("allows a chapter id the content does not have (validated by content, not storage)", async () => {
    const store = await testStore();
    expect(await markChapterEnd("a-chapter-from-a-later-build", AT, store)).toBe(true);
  });

  it("returns false and writes nothing for a bad id or a bad instant", async () => {
    const store = await testStore();
    expect(await markChapterEnd("Not Kebab", AT, store)).toBe(false);
    expect(await markChapterEnd("", AT, store)).toBe(false);
    expect(await markChapterEnd("laws-of-the-game", "yesterday", store)).toBe(false);
    expect(await store.settings.get("chapterEnds")).toBeUndefined();
  });

  it("returns false past the 64 chapter bound", async () => {
    const store = await testStore();
    const done = Object.fromEntries(Array.from({ length: 64 }, (_, i) => [`chapter-${i}`, AT]));
    await store.settings.put({ key: "chapterEnds", value: { version: 1, done } });
    expect(await markChapterEnd("one-more", AT, store)).toBe(false);
    expect(Object.keys(await readChapterEnds(store))).toHaveLength(64);
  });

  it("returns false and never throws when the write is refused", async () => {
    const store = await testStore();
    store.settings.put = () => Promise.reject(new Error("quota"));
    expect(await markChapterEnd("laws-of-the-game", AT, store)).toBe(false);
  });

  it("returns false and never throws when the store cannot be read", async () => {
    const store = await testStore();
    store.settings.get = () => {
      throw new Error("closed");
    };
    expect(await markChapterEnd("laws-of-the-game", AT, store)).toBe(false);
  });

  it("writes no card, no review log and no study day", async () => {
    const store = await testStore();
    await markChapterEnd("laws-of-the-game", AT, store);
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
    expect(await store.studyDays.count()).toBe(0);
  });
});

describe("finishChapterEnd (WR-03)", () => {
  const AT_DATE = new Date(AT);

  it("stores the chapter and one chapter-end unit together", async () => {
    const store = await testStore();
    expect(await finishChapterEnd("laws-of-the-game", AT_DATE, 120_000, store)).toBe(true);
    expect(await readChapterEnds(store)).toEqual({ "laws-of-the-game": AT });
    const days = await store.studyDays.toArray();
    expect(days).toHaveLength(1);
    expect(days[0]?.units).toBe(1);
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ kind: "chapter-end" });
    expect(await store.cards.count()).toBe(0);
  });

  it("stores neither when the unit write fails, so the day count never disagrees with the chapter", async () => {
    const store = await testStore();
    store.studyDays.put = () => Promise.reject(new Error("quota"));
    expect(await finishChapterEnd("laws-of-the-game", AT_DATE, 1000, store)).toBe(false);
    expect(await readChapterEnds(store)).toEqual({});
    expect(await store.settings.get("chapterEnds")).toBeUndefined();
  });

  it("counts no unit when the chapter value is refused", async () => {
    const store = await testStore();
    expect(await finishChapterEnd("Not Kebab", AT_DATE, 1000, store)).toBe(false);
    expect(await store.studyDays.count()).toBe(0);
  });

  it("two concurrent finishes keep the first instant", async () => {
    const store = await testStore();
    const later = new Date(LATER);
    const results = await Promise.all([
      finishChapterEnd("laws-of-the-game", AT_DATE, 1000, store),
      finishChapterEnd("laws-of-the-game", later, 1000, store),
    ]);
    expect(results).toEqual([true, true]);
    expect((await readChapterEnds(store))["laws-of-the-game"]).toBe(AT);
  });
});
