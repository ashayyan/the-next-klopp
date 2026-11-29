// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getSetting, putSetting, SETTING_DEFAULTS } from "./settings.ts";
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
