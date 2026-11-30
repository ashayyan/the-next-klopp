// @vitest-environment node
// The walker profile `wg-fresh` (08-13): no Watch Gym attempt, so the list shows no "Played" badge.
// Seed with `tnk-now=2026-12-10T06:00:00.000Z`. `UPDATE_PROFILES=1` writes
// tests/walker/profiles/wg-fresh.json; a plain run checks the committed file still equals what the
// app would write.
import { describe, expect, it } from "vitest";
import { progressExportSchema } from "../schema.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

describe("walker profile wg-fresh", () => {
  it("holds one study day and no attempt", async () => {
    const profile = await buildProfile({
      studyDays: [{ day: "2026-12-01", units: 1, minutes: 2, lowEnergy: false }],
    });
    writeOrCheckProfile("wg-fresh", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    expect(JSON.stringify(profile)).not.toContain("watch-gym");
  });
});
