// @vitest-environment node
// The walker profile `wg-some-played` (08-13, 08-23, 08-25): four of the six Level 1 missions in
// the fixtures build were played (shot-spot and the three fixtures), so the list shows four "Played"
// badges and "One clip, about 2 min" opens the first one left in list order
// (wg1-city-liverpool-scorer, whose chapter sits second in chapters.json). Seed with `tnk-now=2026-12-10T06:00:00.000Z`.
// `UPDATE_PROFILES=1` writes tests/walker/profiles/wg-some-played.json; a plain run checks the
// committed file.
import { describe, expect, it } from "vitest";
import { nextClip } from "../../watch-gym/select.ts";
import { progressExportSchema } from "../schema.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";
import { BUILD_MISSIONS, playedAttempt } from "./watchGym.ts";

describe("walker profile wg-some-played", () => {
  it("holds a watch-gym attempt for shot-spot and the three fixtures only", async () => {
    const attempts = [
      playedAttempt("wg1-city-liverpool-shot-spot", "2026-12-01T09:00:00.000Z"),
      playedAttempt("fx-wg-player", "2026-12-02T09:00:00.000Z"),
      playedAttempt("fx-wg-tap", "2026-12-03T09:00:00.000Z"),
      playedAttempt("fx-wg-zone", "2026-12-04T09:00:00.000Z"),
    ];
    const profile = await buildProfile({
      attempts,
      studyDays: [{ day: "2026-12-04", units: 4, minutes: 8, lowEnergy: false }],
    });
    writeOrCheckProfile("wg-some-played", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    const played = new Map(
      attempts.map((row) => [(row as { payload: { clipId: string } }).payload.clipId, row.at]),
    );
    expect([...played.keys()].sort()).toEqual([
      "fx-wg-player",
      "fx-wg-tap",
      "fx-wg-zone",
      "wg1-city-liverpool-shot-spot",
    ]);
    expect(nextClip(BUILD_MISSIONS, played)).toBe("wg1-city-liverpool-scorer");
  });
});
