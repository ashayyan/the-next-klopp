// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { setNowForWalker } from "./clock.ts";
import {
  dropTodayQueueIfUnanswered,
  getSetting,
  putSetting,
  SETTING_DEFAULTS,
} from "./settings.ts";
import { testStore } from "./testing.ts";

describe("settings", () => {
  it("reads the default on a fresh store and the stored value after a write", async () => {
    const store = await testStore();
    expect(await getSetting("focus", store)).toBe(false);
    expect(await putSetting("focus", true, store)).toBe(true);
    expect(await getSetting("focus", store)).toBe(true);
    expect(await putSetting("focus", false, store)).toBe(true);
    expect(await getSetting("focus", store)).toBe(false);
  });

  it("has the version 1 defaults: focus off, captions on, 15 reviews a day", async () => {
    const store = await testStore();
    expect(SETTING_DEFAULTS).toEqual({ focus: false, captions: true, reviewCap: 15 });
    expect(await getSetting("focus", store)).toBe(false);
    expect(await getSetting("captions", store)).toBe(true);
    expect(await getSetting("reviewCap", store)).toBe(15);
  });

  it("refuses a value its key schema rejects, without writing", async () => {
    const store = await testStore();
    // @ts-expect-error 35 is not one of the allowed review caps
    expect(await putSetting("reviewCap", 35, store)).toBe(false);
    expect(await store.settings.get("reviewCap")).toBeUndefined();
    expect(await getSetting("reviewCap", store)).toBe(15);
    // @ts-expect-error a string is not a boolean
    expect(await putSetting("focus", "yes", store)).toBe(false);
    expect(await store.settings.count()).toBe(0);
  });

  it("falls back to the default when the stored row is invalid (T-06-07)", async () => {
    const store = await testStore();
    // A row a newer or damaged store might hold; bypasses putSetting on purpose.
    await store.settings.put({ key: "reviewCap", value: 35 } as never);
    expect(await getSetting("reviewCap", store)).toBe(15);
    await store.settings.put({ key: "focus", value: "true" } as never);
    expect(await getSetting("focus", store)).toBe(false);
  });

  it("returns the default and false when the store throws", async () => {
    const broken = new Proxy({} as never, {
      get() {
        throw new Error("store gone");
      },
    });
    expect(await getSetting("focus", broken)).toBe(false);
    expect(await putSetting("focus", true, broken)).toBe(false);
  });
});

describe("dropTodayQueueIfUnanswered", () => {
  const AT = new Date("2026-12-10T06:00:00.000Z");
  afterEach(() => setNowForWalker(null));

  it("deletes today's queue when no card of it was answered, so the new cap applies at once", async () => {
    setNowForWalker(AT);
    const store = await testStore();
    await store.settings.put({
      key: "queue",
      value: { day: "2026-12-10", ids: ["a/q1", "b/q1"], answered: [] },
    });
    expect(await dropTodayQueueIfUnanswered(store)).toBe(true);
    expect(await store.settings.get("queue")).toBeUndefined();
  });

  it("keeps today's queue once a card was answered: the new cap applies from the next learner day", async () => {
    setNowForWalker(AT);
    const store = await testStore();
    const value = { day: "2026-12-10", ids: ["a/q1", "b/q1"], answered: ["a/q1"] };
    await store.settings.put({ key: "queue", value });
    expect(await dropTodayQueueIfUnanswered(store)).toBe(false);
    expect((await store.settings.get("queue"))?.value).toEqual(value);
  });

  it("leaves a queue of another day and a missing queue alone", async () => {
    setNowForWalker(AT);
    const store = await testStore();
    expect(await dropTodayQueueIfUnanswered(store)).toBe(false);
    const value = { day: "2026-12-09", ids: ["a/q1"], answered: [] };
    await store.settings.put({ key: "queue", value });
    expect(await dropTodayQueueIfUnanswered(store)).toBe(false);
    expect((await store.settings.get("queue"))?.value).toEqual(value);
  });

  it("never throws when the store does", async () => {
    const broken = new Proxy({} as never, {
      get() {
        throw new Error("store gone");
      },
    });
    expect(await dropTodayQueueIfUnanswered(broken)).toBe(false);
  });
});
