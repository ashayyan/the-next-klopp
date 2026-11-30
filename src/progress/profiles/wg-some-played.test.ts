// @vitest-environment node
// The walker profile `wg-some-played` (08-13): two of the three fixture missions were played, so the
// list shows two "Played" badges and "One clip, about 2 min" opens the one left (fx-wg-zone). Seed
// with `tnk-now=2026-12-10T06:00:00.000Z`. `UPDATE_PROFILES=1` writes
// tests/walker/profiles/wg-some-played.json; a plain run checks the committed file.
import { describe, expect, it } from "vitest";
import { nextClip } from "../../watch-gym/select.ts";
import { progressExportSchema } from "../schema.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";
import { FIXTURE_MISSIONS, playedAttempt } from "./watchGym.ts";

describe("walker profile wg-some-played", () => {
  it("holds a watch-gym attempt for fx-wg-player and fx-wg-tap only", async () => {
    const attempts = [
      playedAttempt("fx-wg-player", "2026-12-02T09:00:00.000Z"),
      playedAttempt("fx-wg-tap", "2026-12-03T09:00:00.000Z"),
    ];
    const profile = await buildProfile({
      attempts,
      studyDays: [{ day: "2026-12-03", units: 2, minutes: 4, lowEnergy: false }],
    });
    writeOrCheckProfile("wg-some-played", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    const played = new Map(
      attempts.map((row) => [(row as { payload: { clipId: string } }).payload.clipId, row.at]),
    );
    expect([...played.keys()].sort()).toEqual(["fx-wg-player", "fx-wg-tap"]);
    expect(nextClip(FIXTURE_MISSIONS, played)).toBe("fx-wg-zone");
  });
});
