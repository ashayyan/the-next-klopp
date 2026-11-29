// @vitest-environment node
// The walker profile `captions-off` (06-11): the Captions setting stored as off. `UPDATE_PROFILES=1`
// writes tests/walker/profiles/captions-off.json through the real exportProgress; a plain run checks
// the committed file still equals what the app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyImport, parseImport } from "../export.ts";
import { getSetting } from "../settings.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

describe("walker profile captions-off", () => {
  it("holds one settings row, captions false, and nothing else", async () => {
    const profile = await buildProfile({ settings: [{ key: "captions", value: false }] });
    writeOrCheckProfile("captions-off", profile);
    const settings = profile.data.data.find((entry) => entry.tableName === "settings");
    expect(settings?.rows).toEqual([{ key: "captions", value: false }]);
    const others = profile.data.data.filter((entry) => entry.tableName !== "settings");
    expect(others.every((entry) => entry.rows.length === 0)).toBe(true);
  });

  it("imports through the real import path and reads back as off", async () => {
    const text = readFileSync("tests/walker/profiles/captions-off.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await getSetting("captions", store)).toBe(false);
    // The default stays on for a learner who never touched it.
    expect(await getSetting("captions", await testStore())).toBe(true);
  });
});
