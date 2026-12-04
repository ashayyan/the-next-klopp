// @vitest-environment node
// The walker profile `wg-all-played` (08-13, 08-23): all six Level 1 missions in the fixtures build
// were played at different times, the third (fx-wg-tap) longest ago, so "One clip, about 2 min"
// opens it. Seed with `tnk-now=2026-12-10T06:00:00.000Z`. `UPDATE_PROFILES=1` writes
// tests/walker/profiles/wg-all-played.json; a plain run checks the committed file.
import { describe, expect, it } from "vitest";
import { nextClip } from "../../watch-gym/select.ts";
import { progressExportSchema } from "../schema.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";
import { BUILD_MISSIONS, playedAttempt } from "./watchGym.ts";

describe("walker profile wg-all-played", () => {
  it("holds a watch-gym attempt for every mission in the build, fx-wg-tap the oldest", async () => {
    const attempts = [
      playedAttempt("wg1-city-liverpool-shot-spot", "2026-12-06T09:00:00.000Z"),
      playedAttempt("fx-wg-player", "2026-12-04T09:00:00.000Z"),
      playedAttempt("fx-wg-tap", "2026-12-02T09:00:00.000Z"),
      playedAttempt("fx-wg-zone", "2026-12-05T09:00:00.000Z"),
      playedAttempt("wg1-city-liverpool-flank", "2026-12-07T09:00:00.000Z"),
      playedAttempt("wg1-city-liverpool-scorer", "2026-12-08T09:00:00.000Z"),
    ];
    const profile = await buildProfile({
      attempts,
      studyDays: [{ day: "2026-12-08", units: 6, minutes: 12, lowEnergy: false }],
    });
    writeOrCheckProfile("wg-all-played", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    const played = new Map(
      attempts.map((row) => [(row as { payload: { clipId: string } }).payload.clipId, row.at]),
    );
    expect(played.size).toBe(BUILD_MISSIONS.length);
    expect(nextClip(BUILD_MISSIONS, played)).toBe("fx-wg-tap");
  });
});
